import os
import json
import asyncio
import logging
import uuid
from openai import OpenAI
from backend.database import fetch_all, fetch_one, execute_returning, execute

logger = logging.getLogger(__name__)

client = OpenAI(
    api_key=os.environ.get("AI_INTEGRATIONS_OPENAI_API_KEY", ""),
    base_url=os.environ.get("AI_INTEGRATIONS_OPENAI_BASE_URL", "https://api.openai.com/v1"),
)
MODEL = "gpt-4o-mini"


async def generate_role_questions(role_id: str, role_name: str, experience_level: str, skills: list[dict], count: int = 20, description: str = "") -> list[dict]:
    skills_info = []
    for s in skills:
        name = s.get("name", s) if isinstance(s, dict) else s
        skill_id = s.get("skill_id", "") if isinstance(s, dict) else ""
        category = s.get("category", "") if isinstance(s, dict) else ""
        skills_info.append({"name": name, "skill_id": str(skill_id), "category": category})

    skills_detail = "\n".join([f"  - {s['name']} ({s['category']})" if s['category'] else f"  - {s['name']}" for s in skills_info])
    skills_str = ", ".join([s["name"] for s in skills_info])
    skill_ids_map = {s["name"].lower(): s["skill_id"] for s in skills_info if s["skill_id"]}

    mcq_count = max(1, int(count * 0.4))
    numerical_count = max(1, int(count * 0.2))
    scenario_count = max(1, int(count * 0.2))
    decision_count = count - mcq_count - numerical_count - scenario_count

    description_block = ""
    if description:
        description_block = f"""
Role Description (use this to understand daily tasks, tools, deliverables, and tailor questions to match):
{description[:3000]}
"""

    prompt = f"""Generate {count} assessment questions for the following role.

ROLE: {role_name}
EXPERIENCE LEVEL: {experience_level}
{description_block}
SKILLS TO ASSESS (these define the EXACT specialization — questions MUST be specific to these skills):
{skills_detail}

CRITICAL DOMAIN-SPECIFIC RULE:
Every question MUST directly relate to one of the listed skills above AND test practical, on-the-job knowledge. Do NOT generate generic textbook questions. Questions should test what a competent {role_name} would need to know daily.

KNOWLEDGE TRACING STRUCTURE (DKT-aware):
For each skill, create questions at multiple difficulty tiers to trace exactly where the candidate's knowledge begins and ends:
- Foundation (difficulty 1-2): Tests prerequisite concepts needed before applying the skill
- Application (difficulty 3): Tests standard practice and correct usage of the skill
- Analysis (difficulty 4): Tests troubleshooting, optimization, or non-standard situations
- Expert (difficulty 5): Tests advanced judgment, edge cases, or integration of multiple skills
This allows the adaptive system to pinpoint mastery boundaries precisely.

Generate a MIX of question types:
- {mcq_count} MCQ (multiple choice, 4 options) — reference real codes, standards, formulas, and tool-specific workflows
- {numerical_count} Numerical (single correct numeric answer with formula + deterministic solution) — use real-world parameters and industry-standard calculations
- {scenario_count} Scenario (short answer, realistic workplace situation) — describe actual project scenarios with specific constraints
- {decision_count} Decision Reasoning (explain a professional decision with trade-offs) — present real engineering/professional dilemmas

Each question MUST measure real job capability in the specific skill area, not generic textbook recall.

NUMERICAL QUESTIONS RULES:
- Must have ONE correct numeric answer
- Include the formula/calculation in solution_logic
- expected_answer must be a single number (e.g., "42.5")
- scoring_rubric must explain the exact calculation steps
- The calculation must be specific to the skill domain (e.g., heat exchanger sizing for Thermodynamics, beam deflection for Structural)
- Use realistic parameters a professional would encounter

SCENARIO QUESTIONS RULES:
- Present a realistic workplace situation specific to the role's domain (3-5 sentences)
- Include specific project details: type of project, constraints, timeline, stakeholders
- Candidate writes a short answer (2-4 sentences expected)
- scoring_rubric must list specific points to look for
- Scenarios must reflect actual challenges a {role_name} would face

DECISION REASONING RULES:
- Present a decision with 2-3 viable options and trade-offs relevant to the specific skills
- Include context about project constraints, budget, timeline, or safety considerations
- Candidate must justify their choice
- scoring_rubric must outline acceptable reasoning paths

Return STRICT JSON with a "questions" array. Each question object:
{{
  "skill_name": "<MUST match one of the listed skills exactly>",
  "type": "mcq|numerical|scenario|decision",
  "question": "<full question text, specific to the skill domain>",
  "initial_difficulty": <1-5>,
  "options": ["opt1","opt2","opt3","opt4"],  // ONLY for MCQ, null otherwise
  "expected_answer": "<correct answer or ideal response summary>",
  "solution_logic": "<step by step solution/formula for numerical, reasoning for others>",
  "scoring_rubric": "<detailed scoring criteria>",
  "cognitive_level": "recall|application|analysis",
  "discrimination_estimate": "low|medium|high"
}}

Distribute questions across ALL listed skills proportionally. Vary difficulty (1=easy, 5=expert).
Return ONLY valid JSON."""

    def _call():
        return client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": f"You are an expert psychometrician and domain specialist designing practical assessments for: {role_name}. The candidate's specialization is defined by these exact skills: {skills_str}. Every question MUST test real on-the-job knowledge specific to these skills — no generic or textbook questions. Design questions in DKT-aware difficulty tiers (foundation→application→analysis→expert) to trace knowledge boundaries. Reference real industry codes, standards, formulas, and tool workflows. Mix question types (MCQ, numerical, scenario, decision). All numerical questions must have deterministic solutions with realistic parameters. Return only valid JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            max_tokens=16384,
        )

    try:
        response = await asyncio.to_thread(_call)
    except Exception as e:
        logger.error(f"Question generation failed: {e}")
        raise

    content = response.choices[0].message.content or '{"questions": []}'
    try:
        data = json.loads(content)
        questions = data.get("questions", [])
    except json.JSONDecodeError:
        return []

    stored = []
    for q in questions:
        q_type = q.get("type", "mcq").lower()
        if q_type not in ("mcq", "numerical", "scenario", "decision"):
            q_type = "mcq"

        skill_name = (q.get("skill_name") or "").strip().lower()
        skill_id = skill_ids_map.get(skill_name)
        if not skill_id:
            for k, v in skill_ids_map.items():
                if skill_name in k or k in skill_name:
                    skill_id = v
                    break

        options = q.get("options") if q_type == "mcq" else None
        if q_type == "mcq" and (not options or len(options) != 4):
            continue

        try:
            row = execute_returning(
                """INSERT INTO role_questions
                   (role_id, skill_id, type, question_text, options, expected_answer,
                    solution_logic, scoring_rubric, initial_difficulty, cognitive_level,
                    discrimination_estimate, role_version, question_version)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 1, 1)
                   RETURNING id""",
                (
                    role_id,
                    skill_id,
                    q_type,
                    q.get("question", ""),
                    json.dumps(options) if options else None,
                    q.get("expected_answer", ""),
                    q.get("solution_logic", ""),
                    q.get("scoring_rubric", ""),
                    int(q.get("initial_difficulty", 3)),
                    q.get("cognitive_level", "application"),
                    q.get("discrimination_estimate", "medium"),
                )
            )
            stored.append({**q, "id": str(row["id"]), "skill_id": skill_id})
        except Exception as e:
            logger.warning(f"Failed to store question: {e}")

    return stored


def get_role_questions(role_id: str, q_type: str = None, limit: int = 50) -> list[dict]:
    if q_type:
        return fetch_all(
            "SELECT * FROM role_questions WHERE role_id = %s AND type = %s AND is_active = true ORDER BY initial_difficulty LIMIT %s",
            (role_id, q_type, limit)
        )
    return fetch_all(
        "SELECT * FROM role_questions WHERE role_id = %s AND is_active = true ORDER BY initial_difficulty LIMIT %s",
        (role_id, limit)
    )


def select_next_role_question(theta: float, role_id: str, answered_ids: list[str]) -> dict | None:
    from backend.services.irt_engine import item_information

    if answered_ids:
        placeholders = ",".join(["%s"] * len(answered_ids))
        available = fetch_all(
            f"""SELECT id, type, question_text, options, expected_answer, initial_difficulty,
                       discrimination_estimate, cognitive_level, skill_id
                FROM role_questions
                WHERE role_id = %s AND is_active = true AND id NOT IN ({placeholders})
                ORDER BY initial_difficulty""",
            (role_id, *answered_ids)
        )
    else:
        available = fetch_all(
            """SELECT id, type, question_text, options, expected_answer, initial_difficulty,
                      discrimination_estimate, cognitive_level, skill_id
               FROM role_questions
               WHERE role_id = %s AND is_active = true
               ORDER BY initial_difficulty""",
            (role_id,)
        )

    if not available:
        return None

    disc_map = {"low": 0.5, "medium": 1.0, "high": 2.0}

    best_item = None
    best_info = -1.0
    for item in available:
        difficulty_irt = (item["initial_difficulty"] - 3) * 0.8
        disc_val = disc_map.get(item.get("discrimination_estimate", "medium"), 1.0)
        info = item_information(theta, disc_val, difficulty_irt)
        if info > best_info:
            best_info = info
            best_item = item

    return best_item


def start_attempt(candidate_id: str, role_id: str) -> dict:
    existing = fetch_one(
        "SELECT * FROM assessment_attempts WHERE candidate_id = %s AND role_id = %s AND status = 'in_progress'",
        (candidate_id, role_id)
    )
    if existing:
        answered = fetch_all(
            "SELECT question_id FROM attempt_responses WHERE attempt_id = %s",
            (str(existing["id"]),)
        )
        answered_ids = [str(r["question_id"]) for r in answered]
        next_q = select_next_role_question(float(existing.get("theta", 0)), role_id, answered_ids)
        return {
            "attempt_id": str(existing["id"]),
            "status": "in_progress",
            "theta": float(existing.get("theta", 0)),
            "se": float(existing.get("se", 1)),
            "questions_answered": existing.get("questions_answered", 0),
            "next_question": _format_question(next_q) if next_q else None,
        }

    attempt = execute_returning(
        """INSERT INTO assessment_attempts (candidate_id, role_id, status)
           VALUES (%s, %s, 'in_progress') RETURNING id, theta, se""",
        (candidate_id, role_id)
    )

    next_q = select_next_role_question(0.0, role_id, [])

    return {
        "attempt_id": str(attempt["id"]),
        "status": "in_progress",
        "theta": 0.0,
        "se": 1.0,
        "questions_answered": 0,
        "next_question": _format_question(next_q) if next_q else None,
    }


def submit_response(attempt_id: str, question_id: str, answer: str, response_time_ms: int = 0) -> dict:
    from backend.services.irt_engine import estimate_theta_mle
    from backend.services.numerical_scorer import score_numerical, score_mcq

    attempt = fetch_one("SELECT * FROM assessment_attempts WHERE id = %s", (attempt_id,))
    if not attempt:
        raise ValueError("Attempt not found")
    if attempt["status"] != "in_progress":
        raise ValueError("Attempt already completed")

    question = fetch_one("SELECT * FROM role_questions WHERE id = %s", (question_id,))
    if not question:
        raise ValueError("Question not found")

    q_type = question["type"]
    expected = question.get("expected_answer", "")

    if q_type == "mcq":
        try:
            selected = int(answer)
        except (ValueError, TypeError):
            selected = -1
        options = question.get("options")
        if isinstance(options, str):
            options = json.loads(options)
        correct_idx = 0
        if options and expected:
            for i, opt in enumerate(options):
                if opt.strip().lower() == expected.strip().lower():
                    correct_idx = i
                    break
        result = score_mcq(selected, correct_idx)
    elif q_type == "numerical":
        result = score_numerical(answer, expected)
    elif q_type in ("scenario", "decision"):
        result = _score_open_response(
            answer, expected,
            question.get("scoring_rubric", ""),
            question.get("question_text", ""),
            q_type
        )
    else:
        result = {"score": 0.0, "is_correct": False, "reason": "Unknown question type"}

    score_val = result["score"]
    is_correct = result["is_correct"]

    execute_returning(
        """INSERT INTO attempt_responses (attempt_id, question_id, answer, score, is_correct, response_time_ms)
           VALUES (%s, %s, %s, %s, %s, %s) RETURNING id""",
        (attempt_id, question_id, answer, score_val, is_correct, response_time_ms)
    )

    execute(
        """UPDATE role_questions SET
           times_served = times_served + 1,
           times_correct = times_correct + CASE WHEN %s THEN 1 ELSE 0 END,
           avg_response_time_ms = (avg_response_time_ms * times_served + %s) / (times_served + 1)
           WHERE id = %s""",
        (is_correct, response_time_ms, question_id)
    )

    all_responses = fetch_all(
        """SELECT ar.is_correct, rq.initial_difficulty, rq.discrimination_estimate
           FROM attempt_responses ar
           JOIN role_questions rq ON ar.question_id = rq.id
           WHERE ar.attempt_id = %s""",
        (attempt_id,)
    )

    disc_map = {"low": 0.5, "medium": 1.0, "high": 2.0}
    irt_responses = []
    for r in all_responses:
        irt_responses.append({
            "is_correct": r["is_correct"],
            "difficulty": (r["initial_difficulty"] - 3) * 0.8,
            "discrimination": disc_map.get(r.get("discrimination_estimate", "medium"), 1.0),
            "guessing": 0.25 if True else 0,
        })

    theta, se = estimate_theta_mle(irt_responses, float(attempt.get("theta", 0)))
    questions_answered = (attempt.get("questions_answered") or 0) + 1
    total_time = (attempt.get("total_response_time_ms") or 0) + response_time_ms

    execute(
        """UPDATE attempt_responses SET theta_after = %s, se_after = %s
           WHERE attempt_id = %s AND question_id = %s""",
        (theta, se, attempt_id, question_id)
    )

    from backend.services.irt_engine import should_stop
    stop = should_stop(questions_answered, se)

    if stop:
        from backend.services.irt_engine import theta_to_score
        total_score = theta_to_score(theta)
        execute(
            """UPDATE assessment_attempts SET
               theta = %s, se = %s, questions_answered = %s,
               total_score = %s, total_response_time_ms = %s,
               status = 'completed', completed_at = NOW()
               WHERE id = %s""",
            (theta, se, questions_answered, total_score, total_time, attempt_id)
        )

        _update_skill_scores(attempt["candidate_id"], str(attempt["role_id"]), attempt_id)

        answered_ids = [str(r["question_id"]) for r in fetch_all(
            "SELECT question_id FROM attempt_responses WHERE attempt_id = %s", (attempt_id,)
        )]
        return {
            "status": "completed",
            "theta": theta,
            "se": se,
            "total_score": total_score,
            "questions_answered": questions_answered,
            "scoring": result,
            "next_question": None,
        }
    else:
        execute(
            """UPDATE assessment_attempts SET
               theta = %s, se = %s, questions_answered = %s,
               total_response_time_ms = %s
               WHERE id = %s""",
            (theta, se, questions_answered, total_time, attempt_id)
        )

        answered_ids = [str(r["question_id"]) for r in fetch_all(
            "SELECT question_id FROM attempt_responses WHERE attempt_id = %s", (attempt_id,)
        )]
        next_q = select_next_role_question(theta, str(attempt["role_id"]), answered_ids)

        return {
            "status": "in_progress",
            "theta": theta,
            "se": se,
            "questions_answered": questions_answered,
            "scoring": result,
            "next_question": _format_question(next_q) if next_q else None,
        }


def _update_skill_scores(candidate_id: str, role_id: str, attempt_id: str):
    skill_responses = fetch_all(
        """SELECT rq.skill_id, ar.score, ar.is_correct
           FROM attempt_responses ar
           JOIN role_questions rq ON ar.question_id = rq.id
           WHERE ar.attempt_id = %s AND rq.skill_id IS NOT NULL""",
        (attempt_id,)
    )

    skill_scores: dict[str, list[float]] = {}
    for r in skill_responses:
        sid = str(r["skill_id"])
        if sid not in skill_scores:
            skill_scores[sid] = []
        skill_scores[sid].append(float(r["score"]))

    role_weights = {}
    rw_rows = fetch_all("SELECT skill_id, weight FROM role_skills WHERE role_id = %s", (role_id,))
    for rw in rw_rows:
        role_weights[str(rw["skill_id"])] = rw["weight"]

    for sid, scores in skill_scores.items():
        if not scores:
            continue
        ability = sum(scores) / len(scores)

        existing = fetch_one(
            "SELECT * FROM candidate_skill_scores WHERE candidate_id = %s AND skill_id = %s",
            (candidate_id, sid)
        )

        if existing:
            old_ability = float(existing.get("ability", 0))
            old_count = existing.get("attempts_count", 0) or 0
            new_count = old_count + 1
            blended = (old_ability * old_count + ability) / new_count
            confidence = min(1.0, 0.3 + (new_count * 0.15))
            execute(
                """UPDATE candidate_skill_scores SET ability = %s, confidence = %s,
                   attempts_count = %s, last_update = NOW()
                   WHERE candidate_id = %s AND skill_id = %s""",
                (round(blended, 3), round(confidence, 2), new_count, candidate_id, sid)
            )
        else:
            confidence = min(1.0, 0.3 + (len(scores) * 0.05))
            execute_returning(
                """INSERT INTO candidate_skill_scores (candidate_id, skill_id, ability, confidence, attempts_count)
                   VALUES (%s, %s, %s, %s, 1) RETURNING id""",
                (candidate_id, sid, round(ability, 3), confidence)
            )


def _score_open_response(answer: str, expected: str, rubric: str, question_text: str, q_type: str) -> dict:
    if not answer or not answer.strip():
        return {"score": 0.0, "is_correct": False, "reason": "Empty response"}

    prompt = f"""Score the following {q_type} response on a scale of 0.0 to 1.0.

QUESTION: {question_text}

EXPECTED ANSWER / KEY POINTS: {expected}

SCORING RUBRIC: {rubric}

CANDIDATE'S RESPONSE: {answer}

Score based on:
- Relevance and accuracy of the response
- Coverage of key points from the expected answer
- Quality of reasoning and justification
- Professional depth appropriate for the question type

Return ONLY a JSON object:
{{"score": <0.0-1.0>, "reason": "<brief 1-2 sentence justification>"}}"""

    try:
        import asyncio
        def _call():
            return client.chat.completions.create(
                model=MODEL,
                messages=[
                    {"role": "system", "content": "You are a fair, objective assessment scorer. Score responses accurately based on the rubric. Return only valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"},
                max_tokens=256,
            )
        response = _call()
        content = response.choices[0].message.content or '{"score": 0.0, "reason": "Parse error"}'
        data = json.loads(content)
        score = max(0.0, min(1.0, float(data.get("score", 0))))
        is_correct = score >= 0.5
        return {"score": round(score, 2), "is_correct": is_correct, "reason": data.get("reason", "")}
    except Exception as e:
        logger.warning(f"AI scoring failed for {q_type}: {e}")
        return {"score": 0.0, "is_correct": False, "reason": f"AI scoring unavailable: {str(e)}"}


def _format_question(q: dict) -> dict:
    if not q:
        return None
    options = q.get("options")
    if isinstance(options, str):
        try:
            options = json.loads(options)
        except json.JSONDecodeError:
            options = None
    return {
        "id": str(q["id"]),
        "type": q["type"],
        "question_text": q["question_text"],
        "options": options,
        "cognitive_level": q.get("cognitive_level", "application"),
        "skill_id": str(q["skill_id"]) if q.get("skill_id") else None,
    }


def get_attempt_results(attempt_id: str) -> dict | None:
    attempt = fetch_one("SELECT * FROM assessment_attempts WHERE id = %s", (attempt_id,))
    if not attempt:
        return None

    responses = fetch_all(
        """SELECT ar.*, rq.type as q_type, rq.question_text, rq.expected_answer,
                  rq.solution_logic, rq.skill_id, rq.initial_difficulty,
                  s.name as skill_name
           FROM attempt_responses ar
           JOIN role_questions rq ON ar.question_id = rq.id
           LEFT JOIN skills s ON rq.skill_id = s.id
           WHERE ar.attempt_id = %s
           ORDER BY ar.created_at""",
        (attempt_id,)
    )

    skill_breakdown = {}
    for r in responses:
        sname = r.get("skill_name") or "General"
        if sname not in skill_breakdown:
            skill_breakdown[sname] = {"correct": 0, "total": 0, "avg_score": 0}
        skill_breakdown[sname]["total"] += 1
        if r.get("is_correct"):
            skill_breakdown[sname]["correct"] += 1
        skill_breakdown[sname]["avg_score"] += float(r.get("score", 0))

    for sname in skill_breakdown:
        total = skill_breakdown[sname]["total"]
        if total > 0:
            skill_breakdown[sname]["avg_score"] = round(skill_breakdown[sname]["avg_score"] / total, 2)

    return {
        "attempt_id": str(attempt["id"]),
        "candidate_id": str(attempt["candidate_id"]),
        "role_id": str(attempt["role_id"]) if attempt.get("role_id") else None,
        "status": attempt["status"],
        "total_score": float(attempt.get("total_score", 0)),
        "theta": float(attempt.get("theta", 0)),
        "se": float(attempt.get("se", 1)),
        "questions_answered": attempt.get("questions_answered", 0),
        "total_response_time_ms": attempt.get("total_response_time_ms", 0),
        "skill_breakdown": skill_breakdown,
        "responses": [
            {
                "question_id": str(r["question_id"]),
                "question_text": r.get("question_text", ""),
                "type": r.get("q_type", ""),
                "answer": r.get("answer", ""),
                "score": float(r.get("score", 0)),
                "is_correct": r.get("is_correct", False),
                "expected_answer": r.get("expected_answer", ""),
                "solution_logic": r.get("solution_logic", ""),
                "skill_name": r.get("skill_name", ""),
                "response_time_ms": r.get("response_time_ms", 0),
            }
            for r in responses
        ],
    }


def recalibrate_questions(role_id: str, min_served: int = 10):
    questions = fetch_all(
        "SELECT id, times_served, times_correct, initial_difficulty FROM role_questions WHERE role_id = %s AND times_served >= %s",
        (role_id, min_served)
    )

    updated = 0
    for q in questions:
        pct_correct = q["times_correct"] / q["times_served"] if q["times_served"] > 0 else 0.5
        if pct_correct > 0.85 and q["initial_difficulty"] > 1:
            new_diff = q["initial_difficulty"] - 1
            status = "calibrated"
        elif pct_correct < 0.25 and q["initial_difficulty"] < 5:
            new_diff = q["initial_difficulty"] + 1
            status = "calibrated"
        else:
            new_diff = q["initial_difficulty"]
            status = "calibrated"

        execute(
            "UPDATE role_questions SET initial_difficulty = %s, calibration_status = %s WHERE id = %s",
            (new_diff, status, q["id"])
        )
        updated += 1

    return {"recalibrated": updated}
