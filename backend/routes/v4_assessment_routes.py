import json
import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from backend.database import fetch_one, fetch_all, execute_returning, execute

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v4/assessment", tags=["v4-assessment"])


class CreateRoleRequest(BaseModel):
    name: str
    description: Optional[str] = ""
    experience_level: Optional[str] = "mid"
    skills: list[dict] = []


class GenerateQuestionsRequest(BaseModel):
    count: int = 20


class StartAttemptRequest(BaseModel):
    candidate_id: str
    role_id: str


class SubmitResponseRequest(BaseModel):
    question_id: str
    answer: str
    response_time_ms: int = 0


@router.post("/roles")
async def create_role(data: CreateRoleRequest):
    role = execute_returning(
        """INSERT INTO roles (name, description, experience_level)
           VALUES (%s, %s, %s) RETURNING id, name, version""",
        (data.name, data.description, data.experience_level)
    )

    for skill_data in data.skills:
        skill_name = skill_data.get("name", "").strip()
        weight = skill_data.get("weight", 3)
        required_level = skill_data.get("required_level", 3)
        if not skill_name:
            continue

        existing = fetch_one("SELECT id FROM skills WHERE LOWER(name) = LOWER(%s)", (skill_name,))
        if existing:
            skill_id = existing["id"]
        else:
            s = execute_returning(
                "INSERT INTO skills (name, category) VALUES (%s, %s) ON CONFLICT (name, category) DO UPDATE SET name = EXCLUDED.name RETURNING id",
                (skill_name, skill_data.get("category", "Technical"))
            )
            skill_id = s["id"]

        execute_returning(
            """INSERT INTO role_skills (role_id, skill_id, weight, required_level)
               VALUES (%s, %s, %s, %s) ON CONFLICT (role_id, skill_id) DO UPDATE
               SET weight = EXCLUDED.weight, required_level = EXCLUDED.required_level RETURNING id""",
            (role["id"], skill_id, weight, required_level)
        )

    return {
        "id": str(role["id"]),
        "name": role["name"],
        "version": role["version"],
        "skills_linked": len(data.skills),
    }


@router.get("/roles")
async def list_roles():
    roles = fetch_all("SELECT * FROM roles ORDER BY created_at DESC")
    result = []
    for r in roles:
        skill_count = fetch_one("SELECT COUNT(*) as cnt FROM role_skills WHERE role_id = %s", (r["id"],))
        question_count = fetch_one("SELECT COUNT(*) as cnt FROM role_questions WHERE role_id = %s AND is_active = true", (r["id"],))
        result.append({
            "id": str(r["id"]),
            "name": r["name"],
            "version": r["version"],
            "experience_level": r.get("experience_level", ""),
            "description": r.get("description", ""),
            "skills_count": skill_count["cnt"] if skill_count else 0,
            "questions_count": question_count["cnt"] if question_count else 0,
        })
    return result


@router.get("/roles/{role_id}")
async def get_role(role_id: str):
    role = fetch_one("SELECT * FROM roles WHERE id = %s", (role_id,))
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    skills = fetch_all(
        """SELECT rs.*, s.name as skill_name, s.category
           FROM role_skills rs
           JOIN skills s ON rs.skill_id = s.id
           WHERE rs.role_id = %s""",
        (role_id,)
    )

    questions = fetch_all(
        "SELECT id, type, question_text, initial_difficulty, cognitive_level, calibration_status, times_served, times_correct FROM role_questions WHERE role_id = %s AND is_active = true ORDER BY type, initial_difficulty",
        (role_id,)
    )

    return {
        "id": str(role["id"]),
        "name": role["name"],
        "version": role["version"],
        "experience_level": role.get("experience_level", ""),
        "description": role.get("description", ""),
        "skills": [
            {
                "skill_id": str(s["skill_id"]),
                "name": s["skill_name"],
                "category": s.get("category", ""),
                "weight": s["weight"],
                "required_level": s.get("required_level", 3),
            } for s in skills
        ],
        "questions": [
            {
                "id": str(q["id"]),
                "type": q["type"],
                "question_text": q["question_text"][:100] + "..." if len(q.get("question_text", "")) > 100 else q.get("question_text", ""),
                "initial_difficulty": q["initial_difficulty"],
                "cognitive_level": q.get("cognitive_level", ""),
                "calibration_status": q.get("calibration_status", ""),
                "times_served": q.get("times_served", 0),
                "times_correct": q.get("times_correct", 0),
            } for q in questions
        ],
        "question_stats": {
            "total": len(questions),
            "by_type": _count_by(questions, "type"),
            "by_cognitive": _count_by(questions, "cognitive_level"),
            "calibrated": sum(1 for q in questions if q.get("calibration_status") == "calibrated"),
        },
    }


@router.post("/roles/{role_id}/generate-questions")
async def generate_questions(role_id: str, data: GenerateQuestionsRequest):
    from backend.services.assessment_engine import generate_role_questions

    role = fetch_one("SELECT * FROM roles WHERE id = %s", (role_id,))
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    skills = fetch_all(
        """SELECT rs.skill_id, s.name, s.category, rs.weight
           FROM role_skills rs
           JOIN skills s ON rs.skill_id = s.id
           WHERE rs.role_id = %s""",
        (role_id,)
    )

    if not skills:
        raise HTTPException(status_code=400, detail="No skills linked to this role. Add skills first.")

    skill_list = [{"name": s["name"], "skill_id": str(s["skill_id"]), "category": s.get("category", "")} for s in skills]

    questions = await generate_role_questions(
        role_id=role_id,
        role_name=role["name"],
        experience_level=role.get("experience_level", "mid"),
        skills=skill_list,
        count=data.count,
        description=role.get("description", ""),
    )

    type_counts = {}
    for q in questions:
        t = q.get("type", "unknown")
        type_counts[t] = type_counts.get(t, 0) + 1

    return {
        "generated": len(questions),
        "by_type": type_counts,
        "role_id": role_id,
        "role_name": role["name"],
    }


@router.post("/start")
async def start_attempt(data: StartAttemptRequest):
    from backend.services.assessment_engine import start_attempt

    role = fetch_one("SELECT id FROM roles WHERE id = %s", (data.role_id,))
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    q_count = fetch_one(
        "SELECT COUNT(*) as cnt FROM role_questions WHERE role_id = %s AND is_active = true",
        (data.role_id,)
    )
    if not q_count or q_count["cnt"] == 0:
        raise HTTPException(status_code=400, detail="No questions available for this role. Generate questions first.")

    result = start_attempt(data.candidate_id, data.role_id)
    return result


@router.post("/attempts/{attempt_id}/answer")
async def submit_answer(attempt_id: str, data: SubmitResponseRequest):
    from backend.services.assessment_engine import submit_response

    try:
        result = submit_response(attempt_id, data.question_id, data.answer, data.response_time_ms)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/attempts/{attempt_id}/results")
async def get_results(attempt_id: str):
    from backend.services.assessment_engine import get_attempt_results

    result = get_attempt_results(attempt_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attempt not found")
    return result


@router.put("/roles/{role_id}")
async def update_role(role_id: str, data: CreateRoleRequest):
    role = fetch_one("SELECT * FROM roles WHERE id = %s", (role_id,))
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    new_version = (role.get("version") or 1) + 1
    execute(
        """UPDATE roles SET name = %s, description = %s, experience_level = %s,
           version = %s, updated_at = NOW() WHERE id = %s""",
        (data.name, data.description, data.experience_level, new_version, role_id)
    )

    for skill_data in data.skills:
        skill_name = skill_data.get("name", "").strip()
        weight = skill_data.get("weight", 3)
        required_level = skill_data.get("required_level", 3)
        if not skill_name:
            continue

        existing = fetch_one("SELECT id FROM skills WHERE LOWER(name) = LOWER(%s)", (skill_name,))
        if existing:
            skill_id = existing["id"]
        else:
            s = execute_returning(
                "INSERT INTO skills (name, category) VALUES (%s, %s) ON CONFLICT (name, category) DO UPDATE SET name = EXCLUDED.name RETURNING id",
                (skill_name, skill_data.get("category", "Technical"))
            )
            skill_id = s["id"]

        execute_returning(
            """INSERT INTO role_skills (role_id, skill_id, weight, required_level)
               VALUES (%s, %s, %s, %s) ON CONFLICT (role_id, skill_id) DO UPDATE
               SET weight = EXCLUDED.weight, required_level = EXCLUDED.required_level RETURNING id""",
            (role_id, skill_id, weight, required_level)
        )

    return {
        "id": str(role_id),
        "name": data.name,
        "version": new_version,
        "skills_linked": len(data.skills),
    }


@router.get("/candidates/{candidate_id}/skill-scores")
async def get_skill_scores(candidate_id: str):
    scores = fetch_all(
        """SELECT css.*, s.name as skill_name, s.category
           FROM candidate_skill_scores css
           JOIN skills s ON css.skill_id = s.id
           WHERE css.candidate_id = %s
           ORDER BY css.ability DESC""",
        (candidate_id,)
    )
    return [
        {
            "skill_id": str(s["skill_id"]),
            "skill_name": s["skill_name"],
            "category": s.get("category", ""),
            "ability": float(s.get("ability", 0)),
            "confidence": float(s.get("confidence", 0)),
            "attempts_count": s.get("attempts_count", 0),
            "last_update": str(s["last_update"]) if s.get("last_update") else None,
        } for s in scores
    ]


@router.get("/candidates/{candidate_id}/attempts")
async def get_candidate_attempts(candidate_id: str):
    attempts = fetch_all(
        """SELECT aa.*, r.name as role_name
           FROM assessment_attempts aa
           LEFT JOIN roles r ON aa.role_id = r.id
           WHERE aa.candidate_id = %s
           ORDER BY aa.created_at DESC""",
        (candidate_id,)
    )
    return [
        {
            "id": str(a["id"]),
            "role_id": str(a["role_id"]) if a.get("role_id") else None,
            "role_name": a.get("role_name", ""),
            "status": a["status"],
            "total_score": float(a.get("total_score", 0)),
            "theta": float(a.get("theta", 0)),
            "se": float(a.get("se", 1)),
            "questions_answered": a.get("questions_answered", 0),
            "total_response_time_ms": a.get("total_response_time_ms", 0),
            "created_at": str(a["created_at"]),
            "completed_at": str(a["completed_at"]) if a.get("completed_at") else None,
        } for a in attempts
    ]


@router.post("/roles/{role_id}/recalibrate")
async def recalibrate(role_id: str):
    from backend.services.assessment_engine import recalibrate_questions

    role = fetch_one("SELECT id FROM roles WHERE id = %s", (role_id,))
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    result = recalibrate_questions(role_id)
    return result


@router.get("/roles/{role_id}/question-stats")
async def question_stats(role_id: str):
    questions = fetch_all(
        """SELECT id, type, initial_difficulty, times_served, times_correct, calibration_status,
                  avg_response_time_ms, cognitive_level, discrimination_estimate
           FROM role_questions WHERE role_id = %s AND is_active = true""",
        (role_id,)
    )

    total = len(questions)
    if total == 0:
        return {"total": 0, "by_type": {}, "calibration": {}, "difficulty_distribution": {}}

    by_type = _count_by(questions, "type")
    by_calibration = _count_by(questions, "calibration_status")
    by_difficulty = _count_by(questions, "initial_difficulty")

    served = [q for q in questions if q.get("times_served", 0) > 0]
    avg_correct_rate = 0
    if served:
        rates = [q["times_correct"] / q["times_served"] for q in served if q["times_served"] > 0]
        avg_correct_rate = round(sum(rates) / len(rates), 3) if rates else 0

    return {
        "total": total,
        "by_type": by_type,
        "calibration": by_calibration,
        "difficulty_distribution": by_difficulty,
        "avg_correct_rate": avg_correct_rate,
        "total_served": sum(q.get("times_served", 0) for q in questions),
    }


def _count_by(items: list[dict], key: str) -> dict:
    counts = {}
    for item in items:
        val = str(item.get(key, "unknown"))
        counts[val] = counts.get(val, 0) + 1
    return counts
