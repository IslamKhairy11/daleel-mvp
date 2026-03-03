import os
import uuid
import asyncio
import logging
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, BackgroundTasks
from typing import Optional
from backend.database import execute_returning, execute, fetch_one, fetch_all
from backend.services.cv_parser import process_cv
from backend.services.ai_service import ai_parse_cv
from backend.services.skill_matching import store_candidate_skill_embeddings
from backend.config import UPLOAD_DIR
import json

router = APIRouter(prefix="/api/public", tags=["public"])
logger = logging.getLogger(__name__)


def _run_cv_processing(candidate_id: str, file_path: str, job_posting_id: str | None):
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        loop.run_until_complete(_process_cv_background(candidate_id, file_path, job_posting_id))
    finally:
        loop.close()


async def _process_cv_background(candidate_id: str, file_path: str, job_posting_id: str | None):
    try:
        parsed = await process_cv(candidate_id, file_path)

        raw_text = parsed.get("raw_text", "") if isinstance(parsed, dict) else ""
        if raw_text:
            try:
                ai_analysis = await ai_parse_cv(raw_text)
                if ai_analysis and "error" not in ai_analysis:
                    skills = ai_analysis.get("skills", [])
                    tools = ai_analysis.get("tools", [])
                    education = ai_analysis.get("education", [])
                    experience = ai_analysis.get("experience", [])

                    execute(
                        """UPDATE candidate_profiles SET
                           skills_json = %s, tools_json = %s,
                           education_json = %s, experience_json = %s,
                           years_experience = %s, last_employer = %s, last_position = %s
                           WHERE candidate_id = %s""",
                        (json.dumps(skills), json.dumps(tools),
                         json.dumps(education), json.dumps(experience),
                         ai_analysis.get("years_experience", 0),
                         ai_analysis.get("last_employer", ""),
                         ai_analysis.get("last_position", ""),
                         candidate_id)
                    )

                    execute_returning(
                        """INSERT INTO ai_reports (candidate_id, job_posting_id, report_type, cv_analysis, skills_extracted, model_used)
                           VALUES (%s, %s, 'cv_analysis', %s, %s, 'gpt-5-mini')
                           RETURNING id""",
                        (candidate_id, job_posting_id,
                         json.dumps(ai_analysis), json.dumps(skills))
                    )

                    try:
                        store_candidate_skill_embeddings(candidate_id, skills, tools)
                    except Exception as emb_err:
                        logger.warning(f"Embedding generation failed for {candidate_id}: {emb_err}")
            except Exception as e:
                logger.warning(f"AI parsing failed for {candidate_id}: {e}")

    except Exception as e:
        logger.error(f"CV processing failed for {candidate_id}: {e}")
        execute(
            "UPDATE candidates SET parsed_status = 'error' WHERE id = %s",
            (candidate_id,)
        )


@router.post("/apply")
async def public_apply(
    background_tasks: BackgroundTasks,
    name: str = Form(...),
    email: str = Form(...),
    organization_id: str = Form(None),
    job_posting_id: str = Form(None),
    referral_token: str = Form(None),
    cv_file: UploadFile = File(...),
):
    ref_link_id = None
    if referral_token:
        link = fetch_one(
            """SELECT rl.*, jp.organization_id as job_org_id
               FROM referral_links rl
               JOIN job_postings jp ON jp.id = rl.job_posting_id
               WHERE (rl.token = %s OR rl.slug = %s) AND rl.is_active = true""",
            (referral_token, referral_token)
        )
        if link:
            ref_link_id = str(link["id"])
            if not job_posting_id:
                job_posting_id = str(link["job_posting_id"])
            if not organization_id and link.get("job_org_id"):
                organization_id = str(link["job_org_id"])

    if job_posting_id and not ref_link_id:
        jp = fetch_one("SELECT organization_id FROM job_postings WHERE id = %s", (job_posting_id,))
        if not jp:
            raise HTTPException(status_code=400, detail="Invalid job posting")
        organization_id = str(jp["organization_id"])

    candidate = execute_returning(
        """INSERT INTO candidates (name, email, organization_id, job_posting_id, referral_link_id, parsed_status)
           VALUES (%s, %s, %s, %s, %s, 'pending')
           RETURNING id, name, email, organization_id, parsed_status, created_at""",
        (name, email, organization_id, job_posting_id, ref_link_id)
    )

    if ref_link_id:
        execute(
            "UPDATE referral_links SET uses_count = uses_count + 1 WHERE id = %s",
            (ref_link_id,)
        )

    if job_posting_id:
        campaign_roles = fetch_all(
            "SELECT cr.id as role_id, cr.campaign_id FROM campaign_roles cr WHERE cr.job_posting_id = %s",
            (job_posting_id,)
        )
        for cr in campaign_roles:
            existing_cc = fetch_one(
                "SELECT id FROM campaign_candidates WHERE campaign_role_id = %s AND candidate_id = %s",
                (str(cr["role_id"]), str(candidate["id"]))
            )
            if not existing_cc:
                execute(
                    """INSERT INTO campaign_candidates (campaign_id, campaign_role_id, candidate_id, stage, status)
                       VALUES (%s, %s, %s, 'sourced', 'active')""",
                    (str(cr["campaign_id"]), str(cr["role_id"]), str(candidate["id"]))
                )

    ext = os.path.splitext(cv_file.filename)[1] if cv_file.filename else ".pdf"
    original_filename = cv_file.filename or f"cv{ext}"
    filename = f"{candidate['id']}{ext}"
    file_path = os.path.join(UPLOAD_DIR, filename)

    content = await cv_file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    import psycopg2
    execute(
        "UPDATE candidates SET raw_cv_url = %s, cv_data = %s, cv_filename = %s WHERE id = %s",
        (file_path, psycopg2.Binary(content), original_filename, str(candidate["id"]))
    )

    background_tasks.add_task(_run_cv_processing, str(candidate["id"]), file_path, job_posting_id)

    return {
        "success": True,
        "candidate_id": str(candidate["id"]),
        "message": "Application submitted. CV is being processed."
    }


@router.get("/profile/{candidate_id}")
async def get_public_profile(candidate_id: str):
    profile = fetch_one(
        "SELECT * FROM candidate_profiles WHERE candidate_id = %s",
        (candidate_id,)
    )
    candidate = fetch_one(
        "SELECT parsed_status FROM candidates WHERE id = %s",
        (candidate_id,)
    )
    status = candidate["parsed_status"] if candidate else "unknown"

    if not profile:
        return {"status": status, "profile": None}

    profile_data = dict(profile)
    for key in ["education_json", "experience_json", "skills_json", "tools_json"]:
        val = profile_data.get(key)
        if isinstance(val, str):
            try:
                profile_data[key] = json.loads(val)
            except (json.JSONDecodeError, TypeError):
                pass

    return {"status": status, "profile": profile_data}


@router.patch("/profile/{candidate_id}/skills")
async def update_profile_skills(candidate_id: str, data: dict):
    profile = fetch_one(
        "SELECT id FROM candidate_profiles WHERE candidate_id = %s",
        (candidate_id,)
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    skills = data.get("skills", [])
    tools = data.get("tools", [])

    execute(
        "UPDATE candidate_profiles SET skills_json = %s, tools_json = %s WHERE candidate_id = %s",
        (json.dumps(skills), json.dumps(tools), candidate_id)
    )

    return {"success": True}


def _compute_badge_level(overall_score: float) -> str:
    if overall_score >= 75:
        return "Advanced Validation"
    elif overall_score >= 50:
        return "Applied Competency"
    else:
        return "Verified Exposure"


def _compute_confidence_band(skill_scores: dict) -> str:
    if not skill_scores:
        return "Low"
    scores = [v for v in skill_scores.values() if isinstance(v, (int, float))]
    if not scores:
        return "Low"
    avg = sum(scores) / len(scores)
    spread = max(scores) - min(scores) if len(scores) > 1 else 0
    if avg >= 70 and spread <= 30:
        return "High"
    elif avg >= 50:
        return "Medium"
    return "Low"


@router.post("/self-assessment/start")
async def start_self_assessment(data: dict):
    candidate_id = data.get("candidate_id")
    candidate_name = data.get("candidate_name", "")
    candidate_email = data.get("candidate_email", "")
    role_template = data.get("role_template", "")
    role_category = data.get("role_category", "")
    skills_assessed = data.get("skills_assessed", [])
    skill_scores = data.get("skill_scores", {})
    assessment_data = data.get("assessment_data", {})

    if not role_template:
        raise HTTPException(status_code=400, detail="role_template is required")

    score_values = [v for v in skill_scores.values() if isinstance(v, (int, float))]
    overall_score = round(sum(score_values) / len(score_values), 2) if score_values else 0

    badge_level = _compute_badge_level(overall_score)
    confidence_band = _compute_confidence_band(skill_scores)
    public_token = str(uuid.uuid4()).replace("-", "")[:20]

    result = execute_returning(
        """INSERT INTO self_assessments
           (candidate_id, candidate_name, candidate_email, role_template, role_category,
            skills_assessed, skill_scores, overall_score, confidence_band, badge_level,
            is_public, public_token, assessment_data)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
           RETURNING id, public_token, badge_level, overall_score, confidence_band, created_at""",
        (candidate_id, candidate_name, candidate_email, role_template, role_category,
         json.dumps(skills_assessed), json.dumps(skill_scores), overall_score,
         confidence_band, badge_level, True, public_token, json.dumps(assessment_data))
    )

    return {
        "success": True,
        "assessment_id": str(result["id"]),
        "public_token": result["public_token"],
        "badge_level": result["badge_level"],
        "overall_score": float(result["overall_score"]),
        "confidence_band": result["confidence_band"],
        "verification_url": f"/verify/{result['public_token']}"
    }


@router.get("/verify/{public_token}")
async def verify_badge(public_token: str):
    assessment = fetch_one(
        """SELECT id, candidate_name, role_template, role_category,
                  skills_assessed, skill_scores, overall_score, confidence_band,
                  badge_level, is_public, created_at
           FROM self_assessments
           WHERE public_token = %s""",
        (public_token,)
    )

    if not assessment:
        raise HTTPException(status_code=404, detail="Verification not found")

    if not assessment.get("is_public"):
        raise HTTPException(status_code=403, detail="This verification is not public")

    skills_assessed = assessment.get("skills_assessed", [])
    skill_scores = assessment.get("skill_scores", {})
    if isinstance(skills_assessed, str):
        try:
            skills_assessed = json.loads(skills_assessed)
        except (json.JSONDecodeError, TypeError):
            skills_assessed = []
    if isinstance(skill_scores, str):
        try:
            skill_scores = json.loads(skill_scores)
        except (json.JSONDecodeError, TypeError):
            skill_scores = {}

    return {
        "verified": True,
        "verification_id": str(assessment["id"]),
        "candidate_name": assessment.get("candidate_name", ""),
        "role_alignment": assessment.get("role_template", ""),
        "role_category": assessment.get("role_category", ""),
        "validated_skill_areas": skills_assessed,
        "skill_scores": skill_scores,
        "overall_score": float(assessment.get("overall_score", 0)),
        "confidence_band": assessment.get("confidence_band", "Low"),
        "badge_level": assessment.get("badge_level", "Verified Exposure"),
        "assessment_date": str(assessment.get("created_at", "")),
    }
