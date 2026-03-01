import json
import logging
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import io
from backend.database import fetch_one, fetch_all, execute_returning, execute, CANDIDATE_COLS
from backend.services.irt_engine import (
    estimate_theta_mle, select_next_item, should_stop,
    theta_to_score, prob_2pl
)
from backend.services.ai_service import ai_generate_career_report, ai_generate_skill_questions
from backend.services.pdf_service import generate_career_report_pdf

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/assessment", tags=["assessment"])


class StartAssessmentRequest(BaseModel):
    candidate_id: str
    job_posting_id: Optional[str] = None
    referral_token: Optional[str] = None


class SubmitAnswerRequest(BaseModel):
    question_id: str
    selected_index: int
    response_time_ms: int = 0
    tab_switches: int = 0
    focus_lost_duration_ms: int = 0


class IntegrityEventRequest(BaseModel):
    event_type: str
    timestamp_ms: int = 0
    details: Optional[dict] = None


class BehavioralAnswerRequest(BaseModel):
    answers: list[dict]


@router.post("/generate-skill-questions/{candidate_id}")
async def generate_skill_questions(candidate_id: str):
    candidate = fetch_one(f"SELECT {CANDIDATE_COLS} FROM candidates WHERE id = %s", (candidate_id,))
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    existing_count = fetch_one(
        "SELECT COUNT(*) as cnt FROM assessment_questions WHERE candidate_id = %s AND is_active = true",
        (candidate_id,)
    )
    if existing_count and existing_count["cnt"] >= 10:
        return {"status": "already_generated", "count": existing_count["cnt"]}

    profile = fetch_one("SELECT * FROM candidate_profiles WHERE candidate_id = %s", (candidate_id,))
    if not profile:
        raise HTTPException(status_code=400, detail="Profile not found. Please upload your CV first.")

    skills_raw = profile.get("skills_json")
    tools_raw = profile.get("tools_json")
    skills = json.loads(skills_raw) if isinstance(skills_raw, str) else (skills_raw or [])
    tools = json.loads(tools_raw) if isinstance(tools_raw, str) else (tools_raw or [])

    skill_names = [s if isinstance(s, str) else (s.get("name") or s.get("skill") or str(s)) for s in skills]
    tool_names = [t if isinstance(t, str) else (t.get("name") or str(t)) for t in tools]

    if not skill_names and not tool_names:
        raise HTTPException(status_code=400, detail="No skills detected from your CV. Please add skills to your profile first.")

    last_position = profile.get("last_position", "")
    questions = await ai_generate_skill_questions(
        skills=skill_names,
        tools=tool_names,
        last_position=last_position,
        count=20,
    )

    if not questions:
        raise HTTPException(status_code=500, detail="Failed to generate assessment questions. Please try again.")

    stored_count = 0
    skill_coverage = {}
    for q in questions:
        try:
            options = q.get("options", [])
            if len(options) != 4:
                continue
            correct_idx = q.get("correct_index", 0)
            if correct_idx < 0 or correct_idx > 3:
                correct_idx = 0

            skill_tags = q.get("skill_tags", [])
            for tag in skill_tags:
                skill_coverage[tag] = skill_coverage.get(tag, 0) + 1

            execute_returning(
                """INSERT INTO assessment_questions
                   (question_text, options, correct_index, difficulty, discrimination, guessing,
                    category, skill_tags, explanation, candidate_id, is_active)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, true)
                   RETURNING id""",
                (
                    q["question_text"],
                    json.dumps(options),
                    correct_idx,
                    float(q.get("difficulty", 0.0)),
                    float(q.get("discrimination", 1.0)),
                    0.25,
                    q.get("category", "technical"),
                    json.dumps(skill_tags),
                    q.get("explanation", ""),
                    candidate_id,
                )
            )
            stored_count += 1
        except Exception as e:
            logger.warning(f"Failed to store skill question: {e}")

    return {
        "status": "generated",
        "count": stored_count,
        "skill_coverage": skill_coverage,
        "skills_verified": list(skill_coverage.keys()),
    }


@router.post("/start")
async def start_assessment(data: StartAssessmentRequest):
    candidate = fetch_one(
        f"SELECT {CANDIDATE_COLS} FROM candidates WHERE id = %s", (data.candidate_id,)
    )
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    job_context = None
    if data.job_posting_id:
        job = fetch_one("SELECT id, title, description, skills_required FROM job_postings WHERE id = %s", (data.job_posting_id,))
        if job:
            skills = job.get("skills_required", [])
            if isinstance(skills, str):
                try:
                    skills = json.loads(skills)
                except (json.JSONDecodeError, TypeError):
                    skills = []
            job_context = {"title": job["title"], "description": job.get("description", ""), "skills": skills}

    has_skill_questions = fetch_one(
        "SELECT COUNT(*) as cnt FROM assessment_questions WHERE candidate_id = %s AND is_active = true",
        (data.candidate_id,)
    )
    is_skill_mode = has_skill_questions and has_skill_questions["cnt"] > 0
    effective_candidate_id = data.candidate_id if is_skill_mode else None

    skill_context = None
    if is_skill_mode and not job_context:
        profile = fetch_one("SELECT * FROM candidate_profiles WHERE candidate_id = %s", (data.candidate_id,))
        if profile:
            skills_raw = profile.get("skills_json")
            skills_list = json.loads(skills_raw) if isinstance(skills_raw, str) else (skills_raw or [])
            skill_names = [s if isinstance(s, str) else (s.get("name") or s.get("skill") or str(s)) for s in skills_list]
            skill_context = {"mode": "skill_verification", "skills": skill_names, "position": profile.get("last_position", "")}

    existing = fetch_one(
        """SELECT * FROM assessment_sessions
           WHERE candidate_id = %s AND status = 'in_progress'""",
        (data.candidate_id,)
    )
    if existing:
        answered_ids = [
            str(r["question_id"]) for r in fetch_all(
                "SELECT question_id FROM assessment_responses WHERE session_id = %s",
                (str(existing["id"]),)
            )
        ]
        next_q = select_next_item(existing["theta"], answered_ids, data.job_posting_id, candidate_id=effective_candidate_id)

        question_data = None
        if next_q:
            options = next_q["options"]
            if isinstance(options, str):
                options = json.loads(options)
            question_data = {
                "id": str(next_q["id"]),
                "question_text": next_q["question_text"],
                "options": options,
                "category": next_q["category"],
            }

        return {
            "session_id": str(existing["id"]),
            "status": "in_progress",
            "theta": existing["theta"],
            "se": existing["se"],
            "questions_answered": existing["questions_answered"],
            "next_question": question_data,
            "job_context": job_context,
            "skill_context": skill_context,
        }

    if is_skill_mode:
        question_count = has_skill_questions
    elif data.job_posting_id:
        question_count = fetch_one(
            """SELECT COUNT(*) as cnt FROM assessment_questions
               WHERE is_active = true AND (job_posting_id = %s OR job_posting_id IS NULL) AND candidate_id IS NULL""",
            (data.job_posting_id,)
        )
    else:
        question_count = fetch_one(
            "SELECT COUNT(*) as cnt FROM assessment_questions WHERE is_active = true AND candidate_id IS NULL"
        )

    if not question_count or question_count["cnt"] == 0:
        raise HTTPException(status_code=400, detail="No assessment questions available. Please generate your skill verification questions first.")

    max_q = min(20, question_count["cnt"])

    session = execute_returning(
        """INSERT INTO assessment_sessions (candidate_id, job_posting_id, max_questions)
           VALUES (%s, %s, %s)
           RETURNING *""",
        (data.candidate_id, data.job_posting_id, max_q)
    )

    next_q = select_next_item(0.0, [], data.job_posting_id, candidate_id=effective_candidate_id)
    question_data = None
    if next_q:
        options = next_q["options"]
        if isinstance(options, str):
            options = json.loads(options)
        question_data = {
            "id": str(next_q["id"]),
            "question_text": next_q["question_text"],
            "options": options,
            "category": next_q["category"],
        }

    return {
        "session_id": str(session["id"]),
        "status": "in_progress",
        "theta": 0.0,
        "se": 1.0,
        "questions_answered": 0,
        "next_question": question_data,
        "total_questions": max_q,
        "job_context": job_context,
        "skill_context": skill_context,
    }


@router.post("/{session_id}/answer")
async def submit_answer(session_id: str, data: SubmitAnswerRequest):
    session = fetch_one(
        "SELECT * FROM assessment_sessions WHERE id = %s",
        (session_id,)
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session["status"] != "in_progress":
        raise HTTPException(status_code=400, detail="Assessment already completed")

    question = fetch_one(
        "SELECT * FROM assessment_questions WHERE id = %s",
        (data.question_id,)
    )
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    is_correct = data.selected_index == question["correct_index"]

    prev_responses = fetch_all(
        """SELECT ar.*, aq.difficulty, aq.discrimination, aq.guessing
           FROM assessment_responses ar
           JOIN assessment_questions aq ON aq.id = ar.question_id
           WHERE ar.session_id = %s""",
        (session_id,)
    )

    all_responses = list(prev_responses) + [{
        "difficulty": question["difficulty"],
        "discrimination": question["discrimination"],
        "guessing": question.get("guessing", 0.25),
        "is_correct": is_correct,
    }]

    new_theta, new_se = estimate_theta_mle(all_responses, session["theta"])
    questions_answered = session["questions_answered"] + 1

    execute_returning(
        """INSERT INTO assessment_responses
           (session_id, question_id, selected_index, is_correct, response_time_ms, theta_after, se_after, tab_switches, focus_lost_duration_ms)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
           RETURNING id""",
        (session_id, data.question_id, data.selected_index, is_correct,
         data.response_time_ms, new_theta, new_se, data.tab_switches, data.focus_lost_duration_ms)
    )

    execute(
        """UPDATE assessment_sessions
           SET tab_switch_count = COALESCE(tab_switch_count, 0) + %s
           WHERE id = %s""",
        (data.tab_switches, session_id)
    )

    execute(
        """UPDATE assessment_sessions
           SET theta = %s, se = %s, questions_answered = %s
           WHERE id = %s""",
        (new_theta, new_se, questions_answered, session_id)
    )

    stop = should_stop(questions_answered, new_se, session["max_questions"])

    if stop:
        total_time = fetch_one(
            "SELECT COALESCE(SUM(response_time_ms), 0) as total FROM assessment_responses WHERE session_id = %s",
            (session_id,)
        )
        execute(
            """UPDATE assessment_sessions
               SET status = 'completed', completed_at = NOW(), total_time_ms = %s
               WHERE id = %s""",
            (total_time["total"] if total_time else 0, session_id)
        )

        score = theta_to_score(new_theta)
        execute(
            """INSERT INTO cognitive_scores (candidate_id, logical_score, reasoning_score)
               VALUES (%s, %s, %s)
               ON CONFLICT (candidate_id) DO UPDATE
               SET logical_score = EXCLUDED.logical_score,
                   reasoning_score = EXCLUDED.reasoning_score""",
            (str(session["candidate_id"]), score, score)
        )

        try:
            execute(
                """UPDATE campaign_candidates SET stage = 'assessed', updated_at = NOW()
                   WHERE candidate_id = %s AND stage IN ('sourced', 'cv_parsed', 'screened')""",
                (str(session["candidate_id"]),)
            )
        except Exception:
            pass

        return {
            "session_id": session_id,
            "status": "completed",
            "is_correct": is_correct,
            "correct_index": question["correct_index"],
            "explanation": question.get("explanation", ""),
            "theta": new_theta,
            "se": new_se,
            "score": score,
            "questions_answered": questions_answered,
            "next_question": None,
        }

    answered_ids = [str(r["question_id"]) for r in prev_responses] + [data.question_id]

    candidate_skill_count = fetch_one(
        "SELECT COUNT(*) as cnt FROM assessment_questions WHERE candidate_id = %s AND is_active = true",
        (str(session["candidate_id"]),)
    )
    answer_candidate_id = str(session["candidate_id"]) if candidate_skill_count and candidate_skill_count["cnt"] > 0 else None

    next_q = select_next_item(new_theta, answered_ids, str(session["job_posting_id"]) if session.get("job_posting_id") else None, candidate_id=answer_candidate_id)

    question_data = None
    if next_q:
        options = next_q["options"]
        if isinstance(options, str):
            options = json.loads(options)
        question_data = {
            "id": str(next_q["id"]),
            "question_text": next_q["question_text"],
            "options": options,
            "category": next_q["category"],
        }
    else:
        execute(
            """UPDATE assessment_sessions
               SET status = 'completed', completed_at = NOW()
               WHERE id = %s""",
            (session_id,)
        )
        score = theta_to_score(new_theta)
        execute(
            """INSERT INTO cognitive_scores (candidate_id, logical_score, reasoning_score)
               VALUES (%s, %s, %s)
               ON CONFLICT (candidate_id) DO UPDATE
               SET logical_score = EXCLUDED.logical_score,
                   reasoning_score = EXCLUDED.reasoning_score""",
            (str(session["candidate_id"]), score, score)
        )

    return {
        "session_id": session_id,
        "status": "completed" if not question_data else "in_progress",
        "is_correct": is_correct,
        "correct_index": question["correct_index"],
        "explanation": question.get("explanation", ""),
        "theta": new_theta,
        "se": new_se,
        "score": theta_to_score(new_theta),
        "questions_answered": questions_answered,
        "next_question": question_data,
    }


@router.get("/{session_id}")
async def get_session(session_id: str):
    session = fetch_one(
        "SELECT * FROM assessment_sessions WHERE id = %s",
        (session_id,)
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    responses = fetch_all(
        """SELECT ar.*, aq.question_text, aq.category, aq.correct_index, aq.explanation
           FROM assessment_responses ar
           JOIN assessment_questions aq ON aq.id = ar.question_id
           WHERE ar.session_id = %s
           ORDER BY ar.created_at""",
        (session_id,)
    )

    return {
        "session": session,
        "responses": responses,
        "score": theta_to_score(session["theta"]),
    }


@router.get("/candidate/{candidate_id}/results")
async def get_candidate_assessment_results(candidate_id: str):
    sessions = fetch_all(
        """SELECT * FROM assessment_sessions
           WHERE candidate_id = %s
           ORDER BY started_at DESC""",
        (candidate_id,)
    )

    results = []
    for s in sessions:
        results.append({
            **s,
            "score": theta_to_score(s["theta"]),
        })

    return results


@router.get("/job-info/{job_id}")
async def get_job_info_for_assessment(job_id: str):
    job = fetch_one("SELECT id, title, description, skills_required FROM job_postings WHERE id = %s", (job_id,))
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    skills = job.get("skills_required", [])
    if isinstance(skills, str):
        try:
            skills = json.loads(skills)
        except (json.JSONDecodeError, TypeError):
            skills = []
    return {"title": job["title"], "description": job.get("description", ""), "skills": skills}


@router.get("/behavioral/questions")
async def get_behavioral_questions():
    questions = fetch_all(
        "SELECT id, trait, question_text, reverse_scored FROM behavioral_questions WHERE is_active = true ORDER BY trait, created_at"
    )
    return questions


@router.post("/behavioral/submit/{candidate_id}")
async def submit_behavioral(candidate_id: str, data: BehavioralAnswerRequest):
    candidate = fetch_one(
        f"SELECT {CANDIDATE_COLS} FROM candidates WHERE id = %s", (candidate_id,)
    )
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    session = fetch_one(
        """SELECT id FROM assessment_sessions
           WHERE candidate_id = %s AND status = 'completed'
           ORDER BY completed_at DESC LIMIT 1""",
        (candidate_id,)
    )
    if not session:
        raise HTTPException(
            status_code=403,
            detail="Behavioral assessment requires a completed technical assessment session"
        )

    trait_scores: dict[str, list[float]] = {
        "openness": [], "conscientiousness": [], "extraversion": [],
        "agreeableness": [], "neuroticism": [],
    }

    for answer in data.answers:
        question_id = answer.get("question_id")
        rating = answer.get("rating", 3)
        if not isinstance(rating, (int, float)) or rating < 1 or rating > 5:
            rating = 3

        question = fetch_one(
            "SELECT trait, reverse_scored FROM behavioral_questions WHERE id = %s",
            (question_id,)
        )
        if not question:
            continue

        trait = question["trait"]
        reverse = question["reverse_scored"]

        score = (6 - rating) if reverse else rating
        normalized = (score - 1) / 4 * 100

        if trait in trait_scores:
            trait_scores[trait].append(normalized)

    final_scores = {}
    for trait, scores in trait_scores.items():
        if scores:
            final_scores[trait] = round(sum(scores) / len(scores), 1)
        else:
            final_scores[trait] = 50.0

    existing = fetch_one(
        "SELECT candidate_id FROM behavior_scores WHERE candidate_id = %s",
        (candidate_id,)
    )
    if existing:
        execute(
            """UPDATE behavior_scores SET openness = %s, conscientiousness = %s,
               extraversion = %s, agreeableness = %s, neuroticism = %s
               WHERE candidate_id = %s""",
            (final_scores["openness"], final_scores["conscientiousness"],
             final_scores["extraversion"], final_scores["agreeableness"],
             final_scores["neuroticism"], candidate_id)
        )
    else:
        execute_returning(
            """INSERT INTO behavior_scores (candidate_id, openness, conscientiousness, extraversion, agreeableness, neuroticism)
               VALUES (%s, %s, %s, %s, %s, %s)
               RETURNING candidate_id""",
            (candidate_id, final_scores["openness"], final_scores["conscientiousness"],
             final_scores["extraversion"], final_scores["agreeableness"],
             final_scores["neuroticism"])
        )

    return {
        "success": True,
        "scores": final_scores,
    }


@router.get("/candidate/{candidate_id}/career-report")
async def get_career_report(candidate_id: str):
    existing = fetch_one(
        "SELECT * FROM ai_reports WHERE candidate_id = %s AND report_type = 'career_development' ORDER BY created_at DESC LIMIT 1",
        (candidate_id,)
    )
    if existing:
        report_data = existing.get("justification_json") or existing.get("justification_text")
        if isinstance(report_data, str):
            try:
                report_data = json.loads(report_data)
            except (json.JSONDecodeError, TypeError):
                pass
        return {"report": report_data, "created_at": existing.get("created_at")}

    candidate = fetch_one(f"SELECT {CANDIDATE_COLS} FROM candidates WHERE id = %s", (candidate_id,))
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    session = fetch_one(
        "SELECT * FROM assessment_sessions WHERE candidate_id = %s AND status = 'completed' ORDER BY completed_at DESC LIMIT 1",
        (candidate_id,)
    )
    if not session:
        raise HTTPException(status_code=400, detail="No completed assessment found")

    profile = fetch_one("SELECT * FROM candidate_profiles WHERE candidate_id = %s", (candidate_id,))
    cv_analysis = {}
    if profile:
        for key in ["education_json", "experience_json", "skills_json", "tools_json"]:
            val = profile.get(key)
            if isinstance(val, str):
                try:
                    cv_analysis[key.replace("_json", "")] = json.loads(val)
                except (json.JSONDecodeError, TypeError):
                    cv_analysis[key.replace("_json", "")] = val
            else:
                cv_analysis[key.replace("_json", "")] = val or []
        cv_analysis["years_experience"] = profile.get("years_experience", 0)
        cv_analysis["last_position"] = profile.get("last_position", "")
        cv_analysis["last_employer"] = profile.get("last_employer", "")

    ai_cv = fetch_one(
        "SELECT cv_analysis FROM ai_reports WHERE candidate_id = %s AND report_type = 'cv_analysis' ORDER BY created_at DESC LIMIT 1",
        (candidate_id,)
    )
    if ai_cv and ai_cv.get("cv_analysis"):
        ai_data = ai_cv["cv_analysis"]
        if isinstance(ai_data, str):
            try:
                ai_data = json.loads(ai_data)
            except (json.JSONDecodeError, TypeError):
                ai_data = {}
        if isinstance(ai_data, dict):
            cv_analysis["key_strengths"] = ai_data.get("key_strengths", [])
            if not cv_analysis.get("skills"):
                cv_analysis["skills"] = ai_data.get("skills", [])

    assessment_data = {
        "score": theta_to_score(session["theta"]),
        "theta": session["theta"],
        "questions_answered": session["questions_answered"],
    }

    behavioral = fetch_one("SELECT * FROM behavior_scores WHERE candidate_id = %s", (candidate_id,))
    behavioral_scores = dict(behavioral) if behavioral else None

    try:
        report = await ai_generate_career_report(
            candidate["name"], cv_analysis, assessment_data, behavioral_scores
        )
    except Exception as e:
        logger.error(f"Career report generation failed for {candidate_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate career report")

    execute_returning(
        """INSERT INTO ai_reports (candidate_id, job_posting_id, report_type, justification_json, model_used)
           VALUES (%s, %s, 'career_development', %s, 'gpt-4o-mini')
           RETURNING id""",
        (candidate_id, candidate.get("job_posting_id"), json.dumps(report))
    )

    return {"report": report, "created_at": datetime.now(timezone.utc).isoformat()}


@router.get("/candidate/{candidate_id}/career-report/pdf")
async def get_career_report_pdf(candidate_id: str):
    existing = fetch_one(
        "SELECT * FROM ai_reports WHERE candidate_id = %s AND report_type = 'career_development' ORDER BY created_at DESC LIMIT 1",
        (candidate_id,)
    )

    if not existing:
        raise HTTPException(status_code=404, detail="Career report not found. Generate it first.")

    report_data = existing.get("justification_json") or existing.get("justification_text")
    if isinstance(report_data, str):
        try:
            report_data = json.loads(report_data)
        except (json.JSONDecodeError, TypeError):
            raise HTTPException(status_code=500, detail="Invalid report data")

    candidate = fetch_one(f"SELECT {CANDIDATE_COLS} FROM candidates WHERE id = %s", (candidate_id,))
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    profile = fetch_one("SELECT * FROM candidate_profiles WHERE candidate_id = %s", (candidate_id,))
    profile_data = {}
    if profile:
        for key in ["skills_json", "tools_json"]:
            val = profile.get(key)
            if isinstance(val, str):
                try:
                    profile_data[key.replace("_json", "")] = json.loads(val)
                except (json.JSONDecodeError, TypeError):
                    profile_data[key.replace("_json", "")] = []
            else:
                profile_data[key.replace("_json", "")] = val or []
        profile_data["years_experience"] = profile.get("years_experience", 0)
        profile_data["last_position"] = profile.get("last_position", "")
        profile_data["last_employer"] = profile.get("last_employer", "")

    scores_row = fetch_one("SELECT * FROM potential_scores WHERE candidate_id = %s", (candidate_id,))
    scores = dict(scores_row) if scores_row else None

    try:
        pdf_bytes = generate_career_report_pdf(
            candidate_name=candidate["name"],
            report=report_data,
            scores=scores,
            profile=profile_data if profile_data else None,
        )
    except Exception as e:
        logger.error(f"PDF generation failed for {candidate_id}: {e}")
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")

    safe_name = candidate["name"].replace(" ", "_").replace("/", "_")
    safe_name = "".join(c for c in safe_name if c.isalnum() or c in "_-")
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="Career_Report_{safe_name or "Report"}.pdf"'},
    )


@router.post("/{session_id}/integrity-event")
async def log_integrity_event(session_id: str, data: IntegrityEventRequest):
    session = fetch_one("SELECT id, integrity_events FROM assessment_sessions WHERE id = %s", (session_id,))
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    events = session.get("integrity_events") or []
    if isinstance(events, str):
        try:
            events = json.loads(events)
        except (json.JSONDecodeError, TypeError):
            events = []

    events.append({
        "event_type": data.event_type,
        "timestamp_ms": data.timestamp_ms,
        "details": data.details or {},
    })

    execute(
        "UPDATE assessment_sessions SET integrity_events = %s WHERE id = %s",
        (json.dumps(events), session_id)
    )

    if data.event_type == "tab_hidden":
        execute(
            "UPDATE assessment_sessions SET tab_switch_count = COALESCE(tab_switch_count, 0) + 1 WHERE id = %s",
            (session_id,)
        )

    return {"success": True}


@router.get("/analytics/{candidate_id}")
async def get_assessment_analytics(candidate_id: str):
    session = fetch_one(
        """SELECT id, status, theta, se, questions_answered, max_questions,
                  tab_switch_count, total_time_ms, integrity_events,
                  started_at, completed_at
           FROM assessment_sessions WHERE candidate_id = %s
           ORDER BY started_at DESC LIMIT 1""",
        (candidate_id,)
    )
    if not session:
        return {"has_data": False}

    responses = fetch_all(
        """SELECT ar.*, aq.question_text, aq.category, aq.difficulty, aq.skill_tags
           FROM assessment_responses ar
           JOIN assessment_questions aq ON aq.id = ar.question_id
           WHERE ar.session_id = %s
           ORDER BY ar.created_at ASC""",
        (session["id"],)
    )

    per_question = []
    total_response_time = 0
    total_tab_switches = 0
    total_focus_lost = 0
    fastest_time = None
    slowest_time = None
    correct_count = 0

    for r in responses:
        rt = r.get("response_time_ms", 0) or 0
        ts = r.get("tab_switches", 0) or 0
        fl = r.get("focus_lost_duration_ms", 0) or 0
        total_response_time += rt
        total_tab_switches += ts
        total_focus_lost += fl
        if r.get("is_correct"):
            correct_count += 1
        if fastest_time is None or rt < fastest_time:
            fastest_time = rt
        if slowest_time is None or rt > slowest_time:
            slowest_time = rt

        skill_tags = r.get("skill_tags")
        if isinstance(skill_tags, str):
            try:
                skill_tags = json.loads(skill_tags)
            except (json.JSONDecodeError, TypeError):
                skill_tags = []

        per_question.append({
            "question_number": len(per_question) + 1,
            "question_text": r.get("question_text", ""),
            "category": r.get("category", ""),
            "difficulty": r.get("difficulty", 0),
            "skill_tags": skill_tags or [],
            "response_time_ms": rt,
            "is_correct": r.get("is_correct", False),
            "tab_switches": ts,
            "focus_lost_duration_ms": fl,
            "theta_after": r.get("theta_after", 0),
        })

    n = len(responses)
    avg_time = total_response_time / n if n > 0 else 0
    accuracy = (correct_count / n * 100) if n > 0 else 0

    integrity_events = session.get("integrity_events") or []
    if isinstance(integrity_events, str):
        try:
            integrity_events = json.loads(integrity_events)
        except (json.JSONDecodeError, TypeError):
            integrity_events = []

    tab_switch_count = session.get("tab_switch_count", 0) or 0
    integrity_score = max(0, 100 - (tab_switch_count * 10))

    return {
        "has_data": True,
        "session_id": str(session["id"]),
        "status": session.get("status"),
        "questions_answered": session.get("questions_answered", 0),
        "max_questions": session.get("max_questions", 20),
        "started_at": str(session.get("started_at", "")),
        "completed_at": str(session.get("completed_at", "")) if session.get("completed_at") else None,
        "summary": {
            "total_time_ms": session.get("total_time_ms") or total_response_time,
            "avg_time_per_question_ms": round(avg_time),
            "fastest_question_ms": fastest_time or 0,
            "slowest_question_ms": slowest_time or 0,
            "accuracy_percent": round(accuracy, 1),
            "correct_count": correct_count,
            "total_questions": n,
        },
        "integrity": {
            "tab_switch_count": tab_switch_count,
            "total_focus_lost_ms": total_focus_lost,
            "integrity_score": integrity_score,
            "events": integrity_events,
            "risk_level": "high" if tab_switch_count >= 5 else "medium" if tab_switch_count >= 2 else "low",
        },
        "per_question": per_question,
    }
