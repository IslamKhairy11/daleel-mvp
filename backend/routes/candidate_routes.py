import os
import json
import uuid
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends
from fastapi.responses import Response
from backend.models import CandidateResponse, CandidateProfileResponse, PotentialScoreResponse
from backend.database import fetch_one, fetch_all, execute_returning, execute
from backend.services.cv_parser import process_cv
from backend.services.scoring_engine import compute_potential_score
from backend.services.skill_matching import compute_skill_match
from backend.config import UPLOAD_DIR
from backend.deps import get_current_user_dep
from backend.services.rbac import require_permission, get_accessible_job_ids

router = APIRouter(prefix="/api/candidates", tags=["candidates"])


@router.post("", response_model=CandidateResponse)
async def create_candidate(
    name: str = Form(...),
    email: str = Form(...),
    organization_id: str = Form(None),
    cv_file: UploadFile = File(None),
    user=Depends(require_permission("manage_jobs")),
):
    org_id = organization_id or (str(user.organization_id) if user.organization_id else None)

    candidate = execute_returning(
        """INSERT INTO candidates (name, email, organization_id, parsed_status)
           VALUES (%s, %s, %s, 'pending')
           RETURNING id, name, email, organization_id, parsed_status, created_at""",
        (name, email, org_id)
    )

    if cv_file and cv_file.filename:
        ext = os.path.splitext(cv_file.filename)[1]
        original_filename = cv_file.filename
        filename = f"{candidate['id']}{ext}"
        file_path = os.path.join(UPLOAD_DIR, filename)

        content = await cv_file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        import psycopg2
        from backend.database import execute
        execute(
            "UPDATE candidates SET raw_cv_url = %s, cv_data = %s, cv_filename = %s WHERE id = %s",
            (file_path, psycopg2.Binary(content), original_filename, str(candidate["id"]))
        )

        try:
            await process_cv(str(candidate["id"]), file_path)
            candidate["parsed_status"] = "parsed"
        except Exception as e:
            from backend.database import execute as exec2
            exec2(
                "UPDATE candidates SET parsed_status = 'error' WHERE id = %s",
                (str(candidate["id"]),)
            )

    return CandidateResponse(**candidate)


@router.get("/pool/dashboard")
async def get_pool_dashboard(user=Depends(get_current_user_dep)):
    org_id = str(user.organization_id) if user.organization_id else None
    if not org_id:
        return []

    accessible_jobs = get_accessible_job_ids(user)

    base_query = """SELECT c.id, c.name, c.email, c.parsed_status, c.created_at,
               cp.years_experience, cp.last_employer, cp.last_position,
               cp.education_json, cp.experience_json, cp.skills_json, cp.tools_json,
               ps.final_potential_score, ps.technical_score, ps.cognitive_score,
               ps.behavioral_alignment, ps.experience_depth,
               bs.openness, bs.conscientiousness, bs.extraversion, bs.agreeableness, bs.neuroticism
           FROM candidates c
           LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.id
           LEFT JOIN potential_scores ps ON ps.candidate_id = c.id
           LEFT JOIN behavior_scores bs ON bs.candidate_id = c.id
           WHERE c.organization_id = %s"""

    params = [org_id]
    if accessible_jobs is not None:
        if not accessible_jobs:
            return []
        base_query += " AND c.job_posting_id = ANY(%s)"
        params.append(accessible_jobs)

    base_query += " ORDER BY c.created_at DESC"

    rows = fetch_all(base_query, tuple(params))

    result = []
    for r in rows:
        education = r.get("education_json")
        if isinstance(education, str):
            try:
                education = json.loads(education)
            except (json.JSONDecodeError, TypeError):
                education = []
        education = education or []

        experience = r.get("experience_json")
        if isinstance(experience, str):
            try:
                experience = json.loads(experience)
            except (json.JSONDecodeError, TypeError):
                experience = []
        experience = experience or []

        skills = r.get("skills_json")
        if isinstance(skills, str):
            try:
                skills = json.loads(skills)
            except (json.JSONDecodeError, TypeError):
                skills = []
        skills = skills or []

        latest_edu = education[0] if education else {}
        edu_degree = latest_edu.get("degree", "") if isinstance(latest_edu, dict) else str(latest_edu) if latest_edu else ""
        edu_field = latest_edu.get("field", "") if isinstance(latest_edu, dict) else ""
        edu_institution = latest_edu.get("institution", "") if isinstance(latest_edu, dict) else ""

        gaps = []
        yrs = r.get("years_experience")
        score = r.get("final_potential_score")
        if yrs is not None and float(yrs) < 2:
            gaps.append("Low experience")
        if score is not None and float(score) < 40:
            gaps.append("Low score")
        if not skills:
            gaps.append("No skills detected")
        if r.get("parsed_status") == "error":
            gaps.append("CV parse error")
        if r.get("parsed_status") == "pending":
            gaps.append("CV not parsed")

        result.append({
            "id": str(r["id"]),
            "name": r.get("name", ""),
            "email": r.get("email", ""),
            "parsed_status": r.get("parsed_status"),
            "created_at": str(r.get("created_at", "")),
            "years_experience": float(r["years_experience"]) if r.get("years_experience") is not None else None,
            "last_employer": r.get("last_employer"),
            "last_position": r.get("last_position"),
            "education_degree": edu_degree,
            "education_field": edu_field,
            "education_institution": edu_institution,
            "skills": skills[:10] if skills else [],
            "final_score": float(r["final_potential_score"]) if r.get("final_potential_score") is not None else None,
            "technical_score": float(r["technical_score"]) if r.get("technical_score") is not None else None,
            "cognitive_score": float(r["cognitive_score"]) if r.get("cognitive_score") is not None else None,
            "behavioral_alignment": float(r["behavioral_alignment"]) if r.get("behavioral_alignment") is not None else None,
            "experience_depth": float(r["experience_depth"]) if r.get("experience_depth") is not None else None,
            "gaps": gaps,
        })

    return result


@router.get("", response_model=list[CandidateResponse])
async def list_candidates(user=Depends(get_current_user_dep)):
    org_id = str(user.organization_id) if user.organization_id else None
    from backend.database import CANDIDATE_COLS_PREFIXED
    base_query = f"""SELECT {CANDIDATE_COLS_PREFIXED}, ps.final_potential_score, ps.justification_json,
               ps.technical_score, ps.cognitive_score, ps.behavioral_alignment, ps.experience_depth,
               cp.years_experience
               FROM candidates c
               LEFT JOIN potential_scores ps ON ps.candidate_id = c.id
               LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.id"""
    if org_id:
        rows = fetch_all(base_query + " WHERE c.organization_id = %s ORDER BY c.created_at DESC", (org_id,))
    else:
        rows = fetch_all(base_query + " ORDER BY c.created_at DESC")

    result = []
    for r in rows:
        scores = None
        if r.get("final_potential_score") is not None:
            scores = {
                "final_score": r["final_potential_score"],
                "technical_score": r.get("technical_score"),
                "cognitive_score": r.get("cognitive_score"),
                "behavioral_alignment": r.get("behavioral_alignment"),
                "experience_depth": r.get("experience_depth"),
                "justification": r.get("justification_json")
            }
        result.append(CandidateResponse(
            id=r["id"], name=r["name"], email=r["email"],
            organization_id=r.get("organization_id"),
            parsed_status=r.get("parsed_status"),
            created_at=r.get("created_at"),
            scores=scores,
            profile={"years_experience": r.get("years_experience")} if r.get("years_experience") is not None else None
        ))
    return result


@router.delete("/{candidate_id}")
async def delete_candidate(candidate_id: str, user=Depends(require_permission("manage_candidates"))):
    candidate = fetch_one("SELECT id, organization_id FROM candidates WHERE id = %s", (candidate_id,))
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    if str(candidate["organization_id"]) != str(user.organization_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    from backend.database import get_db
    related_tables = [
        "DELETE FROM screening_results WHERE campaign_candidate_id IN (SELECT id FROM campaign_candidates WHERE candidate_id = %s)",
        "DELETE FROM approval_decisions WHERE campaign_candidate_id IN (SELECT id FROM campaign_candidates WHERE candidate_id = %s)",
        "DELETE FROM campaign_candidates WHERE candidate_id = %s",
        "DELETE FROM assessment_responses WHERE session_id IN (SELECT id FROM assessment_sessions WHERE candidate_id = %s)",
        "DELETE FROM assessment_sessions WHERE candidate_id = %s",
        "DELETE FROM ai_reports WHERE candidate_id = %s",
        "DELETE FROM potential_scores WHERE candidate_id = %s",
        "DELETE FROM behavior_scores WHERE candidate_id = %s",
        "DELETE FROM cognitive_scores WHERE candidate_id = %s",
        "DELETE FROM candidate_profiles WHERE candidate_id = %s",
        "DELETE FROM candidate_skill_embeddings WHERE candidate_id = %s",
        "DELETE FROM candidate_skill_scores WHERE candidate_id = %s",
        "DELETE FROM candidate_skill_signals WHERE candidate_id = %s",
        "DELETE FROM candidate_skill_profiles WHERE candidate_id = %s",
        "DELETE FROM self_assessments WHERE candidate_id = %s",
        "DELETE FROM domain_proficiency WHERE candidate_id = %s",
    ]
    with get_db() as conn:
        with conn.cursor() as cur:
            for query in related_tables:
                try:
                    cur.execute(query, (candidate_id,))
                except Exception:
                    pass
            cur.execute("DELETE FROM candidates WHERE id = %s", (candidate_id,))

    return {"success": True, "message": "Candidate deleted"}


@router.delete("/{candidate_id}/campaign/{campaign_candidate_id}")
async def remove_from_campaign(candidate_id: str, campaign_candidate_id: str, user=Depends(require_permission("manage_candidates"))):
    try:
        execute("DELETE FROM campaign_candidates WHERE id = %s AND candidate_id = %s", (campaign_candidate_id, candidate_id))
    except Exception:
        pass
    return {"success": True}


@router.get("/{candidate_id}", response_model=CandidateResponse)
async def get_candidate(candidate_id: str, user=Depends(get_current_user_dep)):
    from backend.database import CANDIDATE_COLS_PREFIXED
    row = fetch_one(
        f"""SELECT {CANDIDATE_COLS_PREFIXED}, ps.final_potential_score, ps.justification_json
           FROM candidates c
           LEFT JOIN potential_scores ps ON ps.candidate_id = c.id
           WHERE c.id = %s""",
        (candidate_id,)
    )
    if not row:
        raise HTTPException(status_code=404, detail="Candidate not found")

    profile = fetch_one(
        "SELECT * FROM candidate_profiles WHERE candidate_id = %s",
        (candidate_id,)
    )

    scores = None
    if row.get("final_potential_score") is not None:
        scores = {
            "final_score": row["final_potential_score"],
            "justification": row.get("justification_json")
        }

    return CandidateResponse(
        id=row["id"], name=row["name"], email=row["email"],
        organization_id=row.get("organization_id"),
        parsed_status=row.get("parsed_status"),
        created_at=row.get("created_at"),
        profile=dict(profile) if profile else None,
        scores=scores
    )


@router.get("/{candidate_id}/profile", response_model=CandidateProfileResponse)
async def get_profile(candidate_id: str, user=Depends(get_current_user_dep)):
    profile = fetch_one(
        "SELECT * FROM candidate_profiles WHERE candidate_id = %s",
        (candidate_id,)
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return CandidateProfileResponse(**profile)


@router.post("/{candidate_id}/score")
async def score_candidate(candidate_id: str, user=Depends(require_permission("score_candidates"))):
    try:
        justification = await compute_potential_score(candidate_id)
        return justification
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{candidate_id}/skill-match")
async def get_skill_match(candidate_id: str, user=Depends(get_current_user_dep)):
    from backend.database import CANDIDATE_COLS
    candidate = fetch_one(
        f"SELECT {CANDIDATE_COLS} FROM candidates WHERE id = %s", (candidate_id,)
    )
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    job_posting_id = candidate.get("job_posting_id")
    if not job_posting_id:
        return {"match_percentage": 0, "matched_skills": [], "missing_skills": [], "extra_skills": [], "details": [], "no_job": True}

    try:
        result = compute_skill_match(candidate_id, str(job_posting_id))
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{candidate_id}/justification")
async def get_justification(candidate_id: str, user=Depends(get_current_user_dep)):
    score = fetch_one(
        "SELECT * FROM potential_scores WHERE candidate_id = %s",
        (candidate_id,)
    )
    if not score:
        raise HTTPException(status_code=404, detail="Score not found. Run scoring first.")
    return score


@router.get("/{candidate_id}/badge")
async def get_candidate_badge(candidate_id: str):
    assessment = fetch_one(
        """SELECT id, role_template, role_category, skills_assessed, skill_scores,
                  overall_score, confidence_band, badge_level, public_token, created_at
           FROM self_assessments
           WHERE candidate_id = %s
           ORDER BY created_at DESC LIMIT 1""",
        (candidate_id,)
    )

    if not assessment:
        score_row = fetch_one(
            "SELECT final_potential_score, technical_score, cognitive_score, behavioral_alignment, experience_depth FROM potential_scores WHERE candidate_id = %s",
            (candidate_id,)
        )
        session_row = fetch_one(
            "SELECT score, job_posting_id FROM assessment_sessions WHERE candidate_id = %s AND status = 'completed' ORDER BY completed_at DESC LIMIT 1",
            (candidate_id,)
        )

        if not score_row and not session_row:
            raise HTTPException(status_code=404, detail="No assessment data found")

        overall = float(score_row["final_potential_score"]) if score_row and score_row.get("final_potential_score") else (float(session_row["score"]) if session_row and session_row.get("score") else 0)

        if overall >= 75:
            badge_level = "Advanced Validation"
        elif overall >= 50:
            badge_level = "Applied Competency"
        else:
            badge_level = "Verified Exposure"

        skills_from_profile = []
        profile = fetch_one("SELECT skills_json FROM candidate_profiles WHERE candidate_id = %s", (candidate_id,))
        if profile and profile.get("skills_json"):
            sk = profile["skills_json"]
            if isinstance(sk, str):
                try:
                    skills_from_profile = json.loads(sk)
                except (json.JSONDecodeError, TypeError):
                    skills_from_profile = []
            elif isinstance(sk, list):
                skills_from_profile = sk

        return {
            "badge_level": badge_level,
            "overall_score": overall,
            "confidence_band": "Medium" if overall >= 50 else "Low",
            "skills": skills_from_profile[:10] if skills_from_profile else [],
            "public_token": None,
            "verification_url": None,
        }

    skill_scores = assessment.get("skill_scores", {})
    if isinstance(skill_scores, str):
        try:
            skill_scores = json.loads(skill_scores)
        except (json.JSONDecodeError, TypeError):
            skill_scores = {}

    skills_assessed = assessment.get("skills_assessed", [])
    if isinstance(skills_assessed, str):
        try:
            skills_assessed = json.loads(skills_assessed)
        except (json.JSONDecodeError, TypeError):
            skills_assessed = []

    public_token = assessment.get("public_token")
    return {
        "badge_level": assessment.get("badge_level", "Verified Exposure"),
        "overall_score": float(assessment.get("overall_score", 0)),
        "confidence_band": assessment.get("confidence_band", "Low"),
        "skills": skills_assessed,
        "skill_scores": skill_scores,
        "role_template": assessment.get("role_template", ""),
        "public_token": public_token,
        "verification_url": f"/verify/{public_token}" if public_token else None,
        "created_at": str(assessment.get("created_at", "")),
    }


@router.get("/{candidate_id}/cv/download")
async def download_cv(candidate_id: str, user=Depends(get_current_user_dep)):
    candidate = fetch_one(
        "SELECT cv_data, cv_filename, name FROM candidates WHERE id = %s",
        (candidate_id,)
    )
    if not candidate or not candidate.get("cv_data"):
        raise HTTPException(status_code=404, detail="CV file not found")

    cv_bytes = bytes(candidate["cv_data"])
    filename = candidate.get("cv_filename") or f"{candidate['name']}_CV.pdf"
    ext = os.path.splitext(filename)[1].lower()
    content_type = "application/pdf" if ext == ".pdf" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document" if ext == ".docx" else "application/octet-stream"

    return Response(
        content=cv_bytes,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
