import os
import uuid
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from typing import Optional
from backend.database import execute_returning, execute, fetch_one
from backend.services.cv_parser import process_cv
from backend.services.ai_service import ai_parse_cv
from backend.config import UPLOAD_DIR
import json

router = APIRouter(prefix="/api/public", tags=["public"])


@router.post("/apply")
async def public_apply(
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
            "SELECT * FROM referral_links WHERE token = %s AND is_active = true",
            (referral_token,)
        )
        if link:
            ref_link_id = str(link["id"])
            if not job_posting_id:
                job_posting_id = str(link["job_posting_id"])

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

    ext = os.path.splitext(cv_file.filename)[1] if cv_file.filename else ".pdf"
    filename = f"{candidate['id']}{ext}"
    file_path = os.path.join(UPLOAD_DIR, filename)

    content = await cv_file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    execute(
        "UPDATE candidates SET raw_cv_url = %s WHERE id = %s",
        (file_path, str(candidate["id"]))
    )

    try:
        parsed = await process_cv(str(candidate["id"]), file_path)

        try:
            raw_text = parsed.get("raw_text", "") if isinstance(parsed, dict) else ""
            if raw_text:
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
                         str(candidate["id"]))
                    )

                    execute_returning(
                        """INSERT INTO ai_reports (candidate_id, job_posting_id, report_type, cv_analysis, skills_extracted, model_used)
                           VALUES (%s, %s, 'cv_analysis', %s, %s, 'gpt-5-mini')
                           RETURNING id""",
                        (str(candidate["id"]), job_posting_id,
                         json.dumps(ai_analysis), json.dumps(skills))
                    )
        except Exception:
            pass

        return {
            "success": True,
            "candidate_id": str(candidate["id"]),
            "message": "Application submitted and CV processed successfully"
        }
    except Exception:
        execute(
            "UPDATE candidates SET parsed_status = 'error' WHERE id = %s",
            (str(candidate["id"]),)
        )
        return {
            "success": True,
            "candidate_id": str(candidate["id"]),
            "message": "Application submitted but CV parsing failed. We'll review it manually."
        }
