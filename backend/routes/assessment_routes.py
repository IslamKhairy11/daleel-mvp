import json
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from backend.database import fetch_one, fetch_all, execute_returning, execute
from backend.services.irt_engine import (
    estimate_theta_mle, select_next_item, should_stop,
    theta_to_score, prob_2pl
)

router = APIRouter(prefix="/api/assessment", tags=["assessment"])


class StartAssessmentRequest(BaseModel):
    candidate_id: str
    job_posting_id: Optional[str] = None
    referral_token: Optional[str] = None


class SubmitAnswerRequest(BaseModel):
    question_id: str
    selected_index: int
    response_time_ms: int = 0


class BehavioralAnswerRequest(BaseModel):
    answers: list[dict]


@router.post("/start")
async def start_assessment(data: StartAssessmentRequest):
    candidate = fetch_one(
        "SELECT * FROM candidates WHERE id = %s", (data.candidate_id,)
    )
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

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
        next_q = select_next_item(existing["theta"], answered_ids, data.job_posting_id)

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
        }

    question_count = fetch_one(
        """SELECT COUNT(*) as cnt FROM assessment_questions
           WHERE is_active = true AND (job_posting_id = %s OR job_posting_id IS NULL)""",
        (data.job_posting_id,)
    ) if data.job_posting_id else fetch_one(
        "SELECT COUNT(*) as cnt FROM assessment_questions WHERE is_active = true"
    )

    if not question_count or question_count["cnt"] == 0:
        raise HTTPException(status_code=400, detail="No assessment questions available. Please ask the employer to generate questions first.")

    max_q = min(20, question_count["cnt"])

    session = execute_returning(
        """INSERT INTO assessment_sessions (candidate_id, job_posting_id, max_questions)
           VALUES (%s, %s, %s)
           RETURNING *""",
        (data.candidate_id, data.job_posting_id, max_q)
    )

    next_q = select_next_item(0.0, [], data.job_posting_id)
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
           (session_id, question_id, selected_index, is_correct, response_time_ms, theta_after, se_after)
           VALUES (%s, %s, %s, %s, %s, %s, %s)
           RETURNING id""",
        (session_id, data.question_id, data.selected_index, is_correct,
         data.response_time_ms, new_theta, new_se)
    )

    execute(
        """UPDATE assessment_sessions
           SET theta = %s, se = %s, questions_answered = %s
           WHERE id = %s""",
        (new_theta, new_se, questions_answered, session_id)
    )

    stop = should_stop(questions_answered, new_se, session["max_questions"])

    if stop:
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
    next_q = select_next_item(new_theta, answered_ids, str(session["job_posting_id"]) if session.get("job_posting_id") else None)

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


@router.get("/behavioral/questions")
async def get_behavioral_questions():
    questions = fetch_all(
        "SELECT id, trait, question_text, reverse_scored FROM behavioral_questions WHERE is_active = true ORDER BY trait, created_at"
    )
    return questions


@router.post("/behavioral/submit/{candidate_id}")
async def submit_behavioral(candidate_id: str, data: BehavioralAnswerRequest):
    candidate = fetch_one(
        "SELECT * FROM candidates WHERE id = %s", (candidate_id,)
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
