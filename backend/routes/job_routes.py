import re
import secrets
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from backend.database import fetch_one, fetch_all, execute_returning, execute
from backend.deps import get_current_user_dep
from backend.services.ai_service import ai_generate_questions, ai_generate_job_recommendations
from backend.services.skill_matching import store_job_skill_embeddings
from backend.services.rbac import require_permission

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


def _generate_slug(title: str) -> str:
    slug = title.lower().strip()
    slug = re.sub(r'[^a-z0-9\s-]', '', slug)
    slug = re.sub(r'[\s-]+', '_', slug)
    slug = slug.strip('_')
    if len(slug) > 80:
        slug = slug[:80].rstrip('_')
    suffix = secrets.token_hex(3)
    return f"{slug}_{suffix}"


class JobPostingCreate(BaseModel):
    title: str
    description: Optional[str] = None
    skills_required: list[str] = []
    experience_min: int = 0


class ReferralLinkCreate(BaseModel):
    max_uses: int = 0
    expires_in_days: int = 30


class AIJobPrompt(BaseModel):
    prompt: str


@router.post("")
async def create_job_posting(data: JobPostingCreate, user=Depends(require_permission("manage_jobs"))):
    import json
    job = execute_returning(
        """INSERT INTO job_postings (organization_id, title, description, skills_required, experience_min, created_by)
           VALUES (%s, %s, %s, %s, %s, %s)
           RETURNING *""",
        (str(user.organization_id), data.title, data.description,
         json.dumps(data.skills_required), data.experience_min, str(user.id))
    )

    if data.skills_required:
        try:
            store_job_skill_embeddings(str(job["id"]), data.skills_required)
        except Exception:
            pass

    return job


@router.get("")
async def list_job_postings(user=Depends(get_current_user_dep)):
    jobs = fetch_all(
        """SELECT jp.*, 
           (SELECT COUNT(*) FROM referral_links rl WHERE rl.job_posting_id = jp.id) as link_count,
           (SELECT COUNT(*) FROM candidates c WHERE c.job_posting_id = jp.id) as candidate_count,
           (SELECT COUNT(*) FROM assessment_questions aq WHERE aq.job_posting_id = jp.id) as question_count
           FROM job_postings jp
           WHERE jp.organization_id = %s
           ORDER BY jp.created_at DESC""",
        (str(user.organization_id),)
    )

    for job in jobs:
        links = fetch_all(
            """SELECT id, token, slug, is_active, uses_count, max_uses, created_at 
               FROM referral_links WHERE job_posting_id = %s AND is_active = true
               ORDER BY created_at DESC""",
            (str(job["id"]),)
        )
        job["referral_links"] = links

    return jobs


@router.get("/{job_id}/candidates")
async def list_job_candidates(job_id: str, user=Depends(get_current_user_dep)):
    job = fetch_one(
        "SELECT id FROM job_postings WHERE id = %s AND organization_id = %s",
        (job_id, str(user.organization_id))
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job posting not found")

    from backend.database import CANDIDATE_COLS_PREFIXED
    candidates = fetch_all(
        f"""SELECT {CANDIDATE_COLS_PREFIXED}, cp.skills_json, cp.years_experience, cp.last_position,
                  ps.final_potential_score, ps.technical_score, ps.behavioral_alignment,
                  ps.experience_depth, ps.cognitive_score,
                  (SELECT COUNT(*) FROM assessment_sessions s WHERE s.candidate_id = c.id AND s.status = 'completed') as completed_assessments
           FROM candidates c
           LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.id
           LEFT JOIN potential_scores ps ON ps.candidate_id = c.id
           WHERE c.job_posting_id = %s
           ORDER BY c.created_at DESC""",
        (job_id,)
    )
    return candidates


@router.get("/{job_id}")
async def get_job_posting(job_id: str, user=Depends(get_current_user_dep)):
    job = fetch_one(
        "SELECT * FROM job_postings WHERE id = %s AND organization_id = %s",
        (job_id, str(user.organization_id))
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job posting not found")
    return job


@router.post("/{job_id}/referral-link")
async def create_referral_link(job_id: str, data: ReferralLinkCreate, user=Depends(require_permission("manage_referral_links"))):
    job = fetch_one(
        "SELECT * FROM job_postings WHERE id = %s AND organization_id = %s",
        (job_id, str(user.organization_id))
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job posting not found")

    token = secrets.token_urlsafe(32)
    slug = _generate_slug(job.get("title", "assessment"))
    expires_at = datetime.now(timezone.utc) + timedelta(days=data.expires_in_days) if data.expires_in_days > 0 else None

    link = execute_returning(
        """INSERT INTO referral_links (job_posting_id, token, slug, created_by, expires_at, max_uses)
           VALUES (%s, %s, %s, %s, %s, %s)
           RETURNING *""",
        (job_id, token, slug, str(user.id), expires_at, data.max_uses)
    )
    return link


@router.get("/{job_id}/referral-links")
async def list_referral_links(job_id: str, user=Depends(get_current_user_dep)):
    links = fetch_all(
        """SELECT rl.*, jp.title as job_title
           FROM referral_links rl
           JOIN job_postings jp ON jp.id = rl.job_posting_id
           WHERE rl.job_posting_id = %s
           ORDER BY rl.created_at DESC""",
        (job_id,)
    )
    return links


@router.post("/{job_id}/generate-questions")
async def generate_questions_for_job(job_id: str, regenerate: bool = False, user=Depends(require_permission("manage_jobs"))):
    import json
    import logging
    logger = logging.getLogger(__name__)

    job = fetch_one(
        "SELECT * FROM job_postings WHERE id = %s AND organization_id = %s",
        (job_id, str(user.organization_id))
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job posting not found")

    existing_count = fetch_one(
        "SELECT COUNT(*) as cnt FROM assessment_questions WHERE job_posting_id = %s",
        (job_id,)
    )
    if existing_count and existing_count["cnt"] > 0 and not regenerate:
        return {"generated": existing_count["cnt"], "already_exists": True, "message": "Questions already generated for this role"}

    if regenerate and existing_count and existing_count["cnt"] > 0:
        execute("DELETE FROM assessment_questions WHERE job_posting_id = %s", (job_id,))
        logger.info(f"Deleted {existing_count['cnt']} existing questions for job {job_id} before regeneration")

    skills = job.get("skills_required", [])
    if isinstance(skills, str):
        try:
            skills = json.loads(skills)
        except (json.JSONDecodeError, TypeError):
            skills = []
    if not skills:
        skills = ["general professional skills"]

    try:
        questions = await ai_generate_questions(job["title"], skills, count=20, job_description=job.get("description", ""))
    except Exception as e:
        logger.error(f"AI question generation failed: {e}")
        raise HTTPException(status_code=500, detail=f"AI question generation failed: {str(e)}")

    if not questions:
        raise HTTPException(status_code=500, detail="AI returned no questions. Please try again.")

    saved = []
    for q in questions:
        try:
            if not q.get("question_text"):
                continue

            options = q.get("options", [])
            if isinstance(options, dict):
                options = list(options.values())
            if not isinstance(options, list) or len(options) < 2:
                continue

            correct_index = q.get("correct_index", 0)
            if isinstance(correct_index, str):
                idx_map = {"A": 0, "B": 1, "C": 2, "D": 3}
                correct_index = idx_map.get(correct_index.upper(), 0)
            correct_index = max(0, min(int(correct_index), len(options) - 1))

            saved_q = execute_returning(
                """INSERT INTO assessment_questions
                   (job_posting_id, category, skill_tags, question_text, options, correct_index,
                    difficulty, discrimination, guessing, explanation)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                   RETURNING id, question_text, category, difficulty""",
                (job_id, q.get("category", "general"),
                 json.dumps(q.get("skill_tags", [])),
                 q["question_text"], json.dumps(options),
                 correct_index,
                 float(q.get("difficulty", 0.0)), float(q.get("discrimination", 1.0)),
                 float(q.get("guessing", 0.25)), q.get("explanation", ""))
            )
            if saved_q:
                saved.append(saved_q)
        except Exception as e:
            logger.warning(f"Skipping question due to error: {e}")
            continue

    return {"generated": len(saved), "questions": saved}


@router.post("/ai-recommend")
async def ai_recommend_job(data: AIJobPrompt, user=Depends(get_current_user_dep)):
    if not data.prompt or len(data.prompt.strip()) < 10:
        raise HTTPException(status_code=400, detail="Please provide a more detailed description")

    try:
        recommendations = await ai_generate_job_recommendations(data.prompt)
        if "error" in recommendations:
            raise HTTPException(status_code=500, detail="AI generation failed")
        return recommendations
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate recommendations: {str(e)}")


@router.get("/referral/validate/{identifier}")
async def validate_referral_link(identifier: str):
    link = fetch_one(
        """SELECT rl.*, jp.title as job_title, jp.description as job_description,
                  jp.skills_required, o.name as organization_name
           FROM referral_links rl
           JOIN job_postings jp ON jp.id = rl.job_posting_id
           JOIN organizations o ON o.id = jp.organization_id
           WHERE rl.slug = %s OR rl.token = %s""",
        (identifier, identifier)
    )
    if not link:
        raise HTTPException(status_code=404, detail="Invalid referral link")

    if not link.get("is_active"):
        raise HTTPException(status_code=410, detail="This referral link has been deactivated")

    if link.get("expires_at"):
        expires = link["expires_at"]
        if hasattr(expires, 'tzinfo') and expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires < datetime.now(timezone.utc):
            raise HTTPException(status_code=410, detail="This referral link has expired")

    if link.get("max_uses", 0) > 0 and link.get("uses_count", 0) >= link["max_uses"]:
        raise HTTPException(status_code=410, detail="This referral link has reached its usage limit")

    return {
        "valid": True,
        "job_title": link["job_title"],
        "job_description": link.get("job_description"),
        "organization_name": link["organization_name"],
        "job_posting_id": str(link["job_posting_id"]),
        "referral_link_id": str(link["id"]),
        "skills_required": link.get("skills_required", []),
    }
