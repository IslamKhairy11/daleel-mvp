import os
import uuid
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends
from backend.models import CandidateResponse, CandidateProfileResponse, PotentialScoreResponse
from backend.database import fetch_one, fetch_all, execute_returning
from backend.services.cv_parser import process_cv
from backend.services.scoring_engine import compute_potential_score
from backend.services.skill_matching import compute_skill_match
from backend.config import UPLOAD_DIR
from backend.deps import get_current_user_dep

router = APIRouter(prefix="/api/candidates", tags=["candidates"])


@router.post("", response_model=CandidateResponse)
async def create_candidate(
    name: str = Form(...),
    email: str = Form(...),
    organization_id: str = Form(None),
    cv_file: UploadFile = File(None),
    user=Depends(get_current_user_dep),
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
        filename = f"{candidate['id']}{ext}"
        file_path = os.path.join(UPLOAD_DIR, filename)

        content = await cv_file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        from backend.database import execute
        execute(
            "UPDATE candidates SET raw_cv_url = %s WHERE id = %s",
            (file_path, str(candidate["id"]))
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


@router.get("", response_model=list[CandidateResponse])
async def list_candidates(user=Depends(get_current_user_dep)):
    org_id = str(user.organization_id) if user.organization_id else None
    base_query = """SELECT c.*, ps.final_potential_score, ps.justification_json,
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


@router.get("/{candidate_id}", response_model=CandidateResponse)
async def get_candidate(candidate_id: str, user=Depends(get_current_user_dep)):
    row = fetch_one(
        """SELECT c.*, ps.final_potential_score, ps.justification_json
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
async def score_candidate(candidate_id: str, user=Depends(get_current_user_dep)):
    try:
        justification = await compute_potential_score(candidate_id)
        return justification
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{candidate_id}/skill-match")
async def get_skill_match(candidate_id: str, user=Depends(get_current_user_dep)):
    candidate = fetch_one(
        "SELECT * FROM candidates WHERE id = %s", (candidate_id,)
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
