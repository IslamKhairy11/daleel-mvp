import os
import uuid
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from backend.database import execute_returning
from backend.services.cv_parser import process_cv
from backend.config import UPLOAD_DIR

router = APIRouter(prefix="/api/public", tags=["public"])


@router.post("/apply")
async def public_apply(
    name: str = Form(...),
    email: str = Form(...),
    organization_id: str = Form(None),
    cv_file: UploadFile = File(...),
):
    candidate = execute_returning(
        """INSERT INTO candidates (name, email, organization_id, parsed_status)
           VALUES (%s, %s, %s, 'pending')
           RETURNING id, name, email, organization_id, parsed_status, created_at""",
        (name, email, organization_id)
    )

    ext = os.path.splitext(cv_file.filename)[1] if cv_file.filename else ".pdf"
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
        parsed = await process_cv(str(candidate["id"]), file_path)
        return {
            "success": True,
            "candidate_id": str(candidate["id"]),
            "parsed_data": parsed,
            "message": "Application submitted and CV processed successfully"
        }
    except Exception as e:
        from backend.database import execute as exec2
        exec2(
            "UPDATE candidates SET parsed_status = 'error' WHERE id = %s",
            (str(candidate["id"]),)
        )
        return {
            "success": True,
            "candidate_id": str(candidate["id"]),
            "parsed_data": None,
            "message": "Application submitted but CV parsing failed. We'll review it manually."
        }
