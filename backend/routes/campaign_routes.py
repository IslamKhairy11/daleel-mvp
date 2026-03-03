import io
import csv
import json
import uuid
import secrets
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
from backend.database import fetch_one, fetch_all, execute_returning, execute
from backend.deps import get_current_user_dep
from backend.services.rbac import require_permission

router = APIRouter(prefix="/api/campaigns", tags=["campaigns"])


class CampaignCreate(BaseModel):
    name: str
    project_name: Optional[str] = None
    location: Optional[str] = None
    business_unit: Optional[str] = None
    deadline: Optional[str] = None
    settings: Optional[dict] = None

class CampaignUpdate(BaseModel):
    name: Optional[str] = None
    project_name: Optional[str] = None
    location: Optional[str] = None
    business_unit: Optional[str] = None
    deadline: Optional[str] = None
    status: Optional[str] = None
    settings: Optional[dict] = None

class CampaignRoleCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    discipline: Optional[str] = None
    experience_min: int = 0
    experience_max: int = 99
    hires_needed: int = 1
    assessment_depth: str = "standard"
    skills_required: list[str] = []
    skills_preferred: list[str] = []
    screening_thresholds: Optional[dict] = None

class CampaignRoleUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    discipline: Optional[str] = None
    experience_min: Optional[int] = None
    experience_max: Optional[int] = None
    hires_needed: Optional[int] = None
    assessment_depth: Optional[str] = None
    skills_required: Optional[list[str]] = None
    skills_preferred: Optional[list[str]] = None
    screening_thresholds: Optional[dict] = None
    status: Optional[str] = None

class WorkflowConfigUpdate(BaseModel):
    config: list[dict]

class AddCandidatesRequest(BaseModel):
    candidate_ids: list[str] = []
    csv_data: Optional[list[dict]] = None

class UpdateStageRequest(BaseModel):
    stage: str
    notes: Optional[str] = None

class ApprovalRequest(BaseModel):
    decision: str
    comments: Optional[str] = None

class BulkScreenRequest(BaseModel):
    campaign_role_id: Optional[str] = None


def _log_audit(org_id: str, actor_id: str, entity_type: str, entity_id: str, action: str, metadata: dict = None):
    execute_returning(
        """INSERT INTO audit_log (organization_id, actor_id, entity_type, entity_id, action, metadata)
           VALUES (%s, %s, %s, %s, %s, %s) RETURNING id""",
        (org_id, actor_id, entity_type, entity_id, action, json.dumps(metadata or {}))
    )


DEFAULT_WORKFLOW = [
    {"step": 1, "name": "Candidate Sourcing", "type": "source", "config": {"methods": ["csv_upload", "manual_entry", "referral_link"]}},
    {"step": 2, "name": "CV Upload & Extraction", "type": "cv_extraction", "config": {"ai_parsing": True, "candidate_confirmation": True}},
    {"step": 3, "name": "Initial Screening", "type": "screening", "config": {"rule_based": True, "ai_assisted": True}},
    {"step": 4, "name": "Technical Assessment", "type": "assessment", "config": {"scenario_based": True, "time_bound": True}},
    {"step": 5, "name": "Justification & Scoring", "type": "justification", "config": {"generate_report": True}},
    {"step": 6, "name": "Review & Approval", "type": "approval", "config": {"require_section_head": True}},
]


@router.post("")
async def create_campaign(data: CampaignCreate, user=Depends(require_permission("create_campaigns"))):
    if not user.organization_id:
        raise HTTPException(status_code=400, detail="User must belong to an organization to create campaigns")

    deadline = None
    if data.deadline:
        try:
            deadline = datetime.fromisoformat(data.deadline.replace("Z", "+00:00"))
        except (ValueError, TypeError):
            pass

    campaign = execute_returning(
        """INSERT INTO campaigns (organization_id, name, project_name, location, business_unit, deadline, settings_json, created_by, status)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'draft')
           RETURNING *""",
        (str(user.organization_id), data.name, data.project_name, data.location,
         data.business_unit, deadline, json.dumps(data.settings or {}), str(user.id))
    )

    _log_audit(str(user.organization_id), str(user.id), "campaign", str(campaign["id"]), "created")

    return campaign


@router.get("")
async def list_campaigns(user=Depends(require_permission("view_candidates"))):
    campaigns = fetch_all(
        """SELECT c.*,
           (SELECT COUNT(*) FROM campaign_roles cr WHERE cr.campaign_id = c.id) as role_count,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_id = c.id) as total_candidates,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_id = c.id AND cc.stage = 'sourced') as sourced,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_id = c.id AND cc.stage = 'cv_parsed') as cv_parsed,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_id = c.id AND cc.stage = 'screened') as screened,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_id = c.id AND cc.stage = 'assessed') as assessed,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_id = c.id AND cc.stage = 'shortlisted') as shortlisted,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_id = c.id AND cc.stage = 'approved') as approved,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_id = c.id AND cc.screening_decision = 'reject') as rejected,
           u.name as creator_name
           FROM campaigns c
           LEFT JOIN users u ON u.id = c.created_by
           WHERE c.organization_id = %s
           ORDER BY c.created_at DESC""",
        (str(user.organization_id),)
    )
    return campaigns


@router.get("/{campaign_id}")
async def get_campaign(campaign_id: str, user=Depends(require_permission("view_candidates"))):
    campaign = fetch_one(
        """SELECT c.*, u.name as creator_name
           FROM campaigns c
           LEFT JOIN users u ON u.id = c.created_by
           WHERE c.id = %s AND c.organization_id = %s""",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    roles = fetch_all(
        """SELECT cr.*,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_role_id = cr.id) as candidate_count,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_role_id = cr.id AND cc.stage = 'shortlisted') as shortlisted_count,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_role_id = cr.id AND cc.screening_decision = 'pass') as screening_pass_count,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_role_id = cr.id AND cc.screening_decision = 'reject') as screening_rejected,
           (SELECT COUNT(*) FROM assessment_questions aq WHERE aq.job_posting_id = cr.job_posting_id) as questions_count
           FROM campaign_roles cr
           WHERE cr.campaign_id = %s
           ORDER BY cr.created_at ASC""",
        (campaign_id,)
    )

    pipeline_stats = fetch_one(
        """SELECT
           COUNT(*) as total,
           COUNT(*) FILTER (WHERE stage = 'sourced') as sourced,
           COUNT(*) FILTER (WHERE stage = 'cv_parsed') as cv_parsed,
           COUNT(*) FILTER (WHERE stage = 'screened') as screened,
           COUNT(*) FILTER (WHERE stage = 'assessed') as assessed,
           COUNT(*) FILTER (WHERE stage = 'scored') as scored,
           COUNT(*) FILTER (WHERE stage = 'shortlisted') as shortlisted,
           COUNT(*) FILTER (WHERE stage = 'approved') as approved,
           COUNT(*) FILTER (WHERE stage = 'rejected') as rejected_stage,
           COUNT(*) FILTER (WHERE screening_decision = 'reject') as auto_rejected,
           COUNT(*) FILTER (WHERE screening_decision = 'pass') as screening_passed,
           COUNT(*) FILTER (WHERE screening_decision = 'conditional') as conditional_pass,
           COUNT(*) FILTER (WHERE final_decision = 'interview') as for_interview,
           COUNT(*) FILTER (WHERE final_decision = 'reject') as final_rejected
           FROM campaign_candidates WHERE campaign_id = %s""",
        (campaign_id,)
    )

    workflow = fetch_one(
        "SELECT * FROM workflow_configs WHERE campaign_id = %s ORDER BY version DESC LIMIT 1",
        (campaign_id,)
    )

    campaign["roles"] = roles
    campaign["pipeline"] = pipeline_stats
    campaign["workflow"] = workflow

    return campaign


@router.put("/{campaign_id}")
async def update_campaign(campaign_id: str, data: CampaignUpdate, user=Depends(require_permission("manage_campaigns"))):
    existing = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Campaign not found")

    updates = []
    params = []
    if data.name is not None:
        updates.append("name = %s")
        params.append(data.name)
    if data.project_name is not None:
        updates.append("project_name = %s")
        params.append(data.project_name)
    if data.location is not None:
        updates.append("location = %s")
        params.append(data.location)
    if data.business_unit is not None:
        updates.append("business_unit = %s")
        params.append(data.business_unit)
    if data.deadline is not None:
        try:
            updates.append("deadline = %s")
            params.append(datetime.fromisoformat(data.deadline.replace("Z", "+00:00")))
        except (ValueError, TypeError):
            pass
    if data.status is not None:
        updates.append("status = %s")
        params.append(data.status)
    if data.settings is not None:
        updates.append("settings_json = %s")
        params.append(json.dumps(data.settings))

    if not updates:
        return existing

    updates.append("updated_at = NOW()")
    params.extend([campaign_id, str(user.organization_id)])

    result = execute_returning(
        f"UPDATE campaigns SET {', '.join(updates)} WHERE id = %s AND organization_id = %s RETURNING *",
        tuple(params)
    )

    _log_audit(str(user.organization_id), str(user.id), "campaign", campaign_id, "updated")
    return result


@router.post("/{campaign_id}/roles")
async def add_campaign_role(campaign_id: str, data: CampaignRoleCreate, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    role_description = data.description or f"Campaign role: {data.discipline or 'General'} - {data.title}"

    job = execute_returning(
        """INSERT INTO job_postings (organization_id, title, description, skills_required, experience_min, created_by)
           VALUES (%s, %s, %s, %s, %s, %s) RETURNING *""",
        (str(user.organization_id), data.title,
         role_description,
         json.dumps(data.skills_required), data.experience_min, str(user.id))
    )

    role = execute_returning(
        """INSERT INTO campaign_roles (campaign_id, job_posting_id, title, description, discipline, experience_min, experience_max,
           hires_needed, assessment_depth, skills_required, skills_preferred, screening_thresholds)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING *""",
        (campaign_id, str(job["id"]), data.title, role_description, data.discipline, data.experience_min, data.experience_max,
         data.hires_needed, data.assessment_depth,
         json.dumps(data.skills_required), json.dumps(data.skills_preferred),
         json.dumps(data.screening_thresholds or {}))
    )

    existing_wf = fetch_one(
        "SELECT * FROM workflow_configs WHERE campaign_id = %s AND campaign_role_id = %s",
        (campaign_id, str(role["id"]))
    )
    if not existing_wf:
        execute_returning(
            """INSERT INTO workflow_configs (campaign_id, campaign_role_id, config_json)
               VALUES (%s, %s, %s) RETURNING id""",
            (campaign_id, str(role["id"]), json.dumps(DEFAULT_WORKFLOW))
        )

    _log_audit(str(user.organization_id), str(user.id), "campaign_role", str(role["id"]),
               "role_added", {"campaign_id": campaign_id, "title": data.title})

    return role


@router.get("/{campaign_id}/roles")
async def list_campaign_roles(campaign_id: str, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    roles = fetch_all(
        """SELECT cr.*,
           jp.id as job_posting_id,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_role_id = cr.id) as candidate_count,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_role_id = cr.id AND cc.stage = 'shortlisted') as shortlisted,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_role_id = cr.id AND cc.screening_decision = 'pass') as screening_passed,
           (SELECT COUNT(*) FROM campaign_candidates cc WHERE cc.campaign_role_id = cr.id AND cc.screening_decision = 'reject') as screening_rejected,
           (SELECT COUNT(*) FROM assessment_questions aq WHERE aq.job_posting_id = cr.job_posting_id) as questions_count
           FROM campaign_roles cr
           LEFT JOIN job_postings jp ON jp.id = cr.job_posting_id
           WHERE cr.campaign_id = %s
           ORDER BY cr.created_at ASC""",
        (campaign_id,)
    )
    return roles


@router.put("/{campaign_id}/roles/{role_id}")
async def update_campaign_role(campaign_id: str, role_id: str, data: CampaignRoleUpdate, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    existing = fetch_one("SELECT * FROM campaign_roles WHERE id = %s AND campaign_id = %s", (role_id, campaign_id))
    if not existing:
        raise HTTPException(status_code=404, detail="Role not found")

    updates = []
    params = []
    for field in ["title", "description", "discipline", "experience_min", "experience_max", "hires_needed", "assessment_depth", "status"]:
        val = getattr(data, field, None)
        if val is not None:
            updates.append(f"{field} = %s")
            params.append(val)
    if data.skills_required is not None:
        updates.append("skills_required = %s")
        params.append(json.dumps(data.skills_required))
    if data.skills_preferred is not None:
        updates.append("skills_preferred = %s")
        params.append(json.dumps(data.skills_preferred))
    if data.screening_thresholds is not None:
        updates.append("screening_thresholds = %s")
        params.append(json.dumps(data.screening_thresholds))

    if not updates:
        return existing

    updates.append("updated_at = NOW()")
    params.extend([role_id, campaign_id])

    result = execute_returning(
        f"UPDATE campaign_roles SET {', '.join(updates)} WHERE id = %s AND campaign_id = %s RETURNING *",
        tuple(params)
    )

    job_posting_id = existing.get("job_posting_id")
    if job_posting_id:
        jp_updates = []
        jp_params = []
        if data.title is not None:
            jp_updates.append("title = %s")
            jp_params.append(data.title)
        if data.description is not None:
            jp_updates.append("description = %s")
            jp_params.append(data.description)
        if data.skills_required is not None:
            jp_updates.append("skills_required = %s")
            jp_params.append(json.dumps(data.skills_required))
        if jp_updates:
            jp_params.append(str(job_posting_id))
            execute(f"UPDATE job_postings SET {', '.join(jp_updates)} WHERE id = %s", tuple(jp_params))

    return result


@router.delete("/{campaign_id}/roles/{role_id}")
async def delete_campaign_role(campaign_id: str, role_id: str, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    existing = fetch_one("SELECT * FROM campaign_roles WHERE id = %s AND campaign_id = %s", (role_id, campaign_id))
    if not existing:
        raise HTTPException(status_code=404, detail="Role not found")

    candidate_count = fetch_one(
        "SELECT COUNT(*) as cnt FROM campaign_candidates WHERE campaign_role_id = %s",
        (role_id,)
    )
    if candidate_count and candidate_count["cnt"] > 0:
        raise HTTPException(status_code=400, detail=f"Cannot delete role with {candidate_count['cnt']} candidates. Remove candidates first.")

    execute("DELETE FROM workflow_configs WHERE campaign_role_id = %s", (role_id,))
    execute("DELETE FROM campaign_roles WHERE id = %s AND campaign_id = %s", (role_id, campaign_id))

    _log_audit(str(user.organization_id), str(user.id), "campaign_role", role_id,
               "role_deleted", {"campaign_id": campaign_id, "title": existing.get("title", "")})

    return {"success": True}


class GenerateDescriptionRequest(BaseModel):
    title: str
    discipline: Optional[str] = None
    skills: list[str] = []
    experience_min: int = 0
    experience_max: int = 99

@router.post("/generate-role-description")
async def generate_role_description(data: GenerateDescriptionRequest, user=Depends(get_current_user_dep)):
    import os
    from openai import OpenAI

    ai_client = OpenAI(
        api_key=os.environ.get("AI_INTEGRATIONS_OPENAI_API_KEY", ""),
        base_url=os.environ.get("AI_INTEGRATIONS_OPENAI_BASE_URL", "https://api.openai.com/v1"),
    )

    skills_str = ", ".join(data.skills) if data.skills else "general professional skills"
    exp_range = f"{data.experience_min}-{data.experience_max}" if data.experience_max < 99 else f"{data.experience_min}+"

    prompt = f"""Generate a detailed job description for the following role. Focus on responsibilities, required competencies, and expected deliverables.

Role Title: {data.title}
Discipline: {data.discipline or 'General'}
Experience: {exp_range} years
Key Skills: {skills_str}

Write a clear, professional job description in 3-5 paragraphs that covers:
1. Role overview and purpose
2. Key responsibilities and day-to-day activities
3. Technical competencies and tools required
4. Expected outcomes and deliverables

The description should be specific enough that assessment questions can be generated from it to test domain expertise. Focus on practical, real-world tasks rather than generic requirements. Write in professional but accessible language. Return ONLY the description text, no headers or formatting."""

    try:
        import asyncio
        def _call():
            return ai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": f"You are an expert technical recruiter specializing in {data.discipline or 'professional'} roles. Write practical, domain-specific job descriptions that clearly define the technical expectations."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=2048,
            )
        response = await asyncio.to_thread(_call)
        description = response.choices[0].message.content.strip()
        return {"description": description}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")


@router.put("/{campaign_id}/roles/{role_id}/workflow")
async def update_workflow(campaign_id: str, role_id: str, data: WorkflowConfigUpdate, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    existing = fetch_one(
        "SELECT * FROM workflow_configs WHERE campaign_id = %s AND campaign_role_id = %s ORDER BY version DESC LIMIT 1",
        (campaign_id, role_id)
    )

    new_version = (existing["version"] + 1) if existing else 1

    wf = execute_returning(
        """INSERT INTO workflow_configs (campaign_id, campaign_role_id, config_json, version)
           VALUES (%s, %s, %s, %s) RETURNING *""",
        (campaign_id, role_id, json.dumps(data.config), new_version)
    )

    _log_audit(str(user.organization_id), str(user.id), "workflow", str(wf["id"]),
               "workflow_updated", {"version": new_version})

    return wf


@router.post("/{campaign_id}/roles/{role_id}/candidates")
async def add_candidates_to_role(campaign_id: str, role_id: str, data: AddCandidatesRequest, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    role = fetch_one("SELECT * FROM campaign_roles WHERE id = %s AND campaign_id = %s", (role_id, campaign_id))
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    added = []

    if data.csv_data:
        for entry in data.csv_data:
            name = entry.get("name", "").strip()
            email = entry.get("email", "").strip()
            if not name or not email:
                continue

            existing_candidate = fetch_one("SELECT id FROM candidates WHERE email = %s AND organization_id = %s",
                                            (email, str(user.organization_id)))

            if existing_candidate:
                cand_id = str(existing_candidate["id"])
            else:
                new_cand = execute_returning(
                    """INSERT INTO candidates (name, email, organization_id, job_posting_id, parsed_status)
                       VALUES (%s, %s, %s, %s, 'pending') RETURNING id""",
                    (name, email, str(user.organization_id), str(role["job_posting_id"]) if role.get("job_posting_id") else None)
                )
                cand_id = str(new_cand["id"])

            existing_cc = fetch_one(
                "SELECT id FROM campaign_candidates WHERE campaign_role_id = %s AND candidate_id = %s",
                (role_id, cand_id)
            )
            if not existing_cc:
                cc = execute_returning(
                    """INSERT INTO campaign_candidates (campaign_id, campaign_role_id, candidate_id, stage, status)
                       VALUES (%s, %s, %s, 'sourced', 'active') RETURNING id""",
                    (campaign_id, role_id, cand_id)
                )
                added.append({"campaign_candidate_id": str(cc["id"]), "candidate_id": cand_id, "name": name, "email": email})

    for cand_id in data.candidate_ids:
        existing_cc = fetch_one(
            "SELECT id FROM campaign_candidates WHERE campaign_role_id = %s AND candidate_id = %s",
            (role_id, cand_id)
        )
        if not existing_cc:
            cand = fetch_one("SELECT name, email FROM candidates WHERE id = %s", (cand_id,))
            if cand:
                cc = execute_returning(
                    """INSERT INTO campaign_candidates (campaign_id, campaign_role_id, candidate_id, stage, status)
                       VALUES (%s, %s, %s, 'sourced', 'active') RETURNING id""",
                    (campaign_id, role_id, cand_id)
                )
                added.append({"campaign_candidate_id": str(cc["id"]), "candidate_id": cand_id,
                              "name": cand["name"], "email": cand["email"]})

    _log_audit(str(user.organization_id), str(user.id), "campaign_role", role_id,
               "candidates_added", {"count": len(added)})

    return {"added": len(added), "candidates": added}


@router.get("/{campaign_id}/roles/{role_id}/candidates")
async def list_role_candidates(campaign_id: str, role_id: str, stage: str = None, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    query = """SELECT cc.*, c.name, c.email, c.parsed_status, c.raw_cv_url,
               cp.years_experience, cp.skills_json, cp.tools_json, cp.last_employer, cp.last_position,
               ps.final_potential_score, ps.technical_score, ps.cognitive_score,
               ps.behavioral_alignment, ps.experience_depth, ps.justification_json
               FROM campaign_candidates cc
               JOIN candidates c ON c.id = cc.candidate_id
               LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.id
               LEFT JOIN potential_scores ps ON ps.candidate_id = c.id
               WHERE cc.campaign_id = %s AND cc.campaign_role_id = %s"""
    params = [campaign_id, role_id]

    if stage:
        query += " AND cc.stage = %s"
        params.append(stage)

    query += " ORDER BY COALESCE(ps.final_potential_score, 0) DESC, cc.created_at ASC"

    candidates = fetch_all(query, tuple(params))

    for c in candidates:
        for key in ["skills_json", "tools_json"]:
            val = c.get(key)
            if isinstance(val, str):
                try:
                    c[key] = json.loads(val)
                except (json.JSONDecodeError, TypeError):
                    pass

    return candidates


@router.put("/{campaign_id}/candidates/{cc_id}/stage")
async def update_candidate_stage(campaign_id: str, cc_id: str, data: UpdateStageRequest, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    cc = fetch_one("SELECT * FROM campaign_candidates WHERE id = %s AND campaign_id = %s", (cc_id, campaign_id))
    if not cc:
        raise HTTPException(status_code=404, detail="Campaign candidate not found")

    old_stage = cc["stage"]

    result = execute_returning(
        """UPDATE campaign_candidates SET stage = %s, notes = COALESCE(%s, notes), updated_at = NOW()
           WHERE id = %s RETURNING *""",
        (data.stage, data.notes, cc_id)
    )

    _log_audit(str(user.organization_id), str(user.id), "campaign_candidate", cc_id,
               "stage_changed", {"from": old_stage, "to": data.stage, "campaign_id": campaign_id})

    return result


@router.post("/{campaign_id}/candidates/{cc_id}/approve")
async def approve_candidate(campaign_id: str, cc_id: str, data: ApprovalRequest, user=Depends(require_permission("approve_candidates"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    cc = fetch_one("SELECT * FROM campaign_candidates WHERE id = %s AND campaign_id = %s", (cc_id, campaign_id))
    if not cc:
        raise HTTPException(status_code=404, detail="Campaign candidate not found")

    previous_decision = cc.get("final_decision")

    decision = execute_returning(
        """INSERT INTO approval_decisions (campaign_candidate_id, decided_by, decision, comments, previous_decision)
           VALUES (%s, %s, %s, %s, %s) RETURNING *""",
        (cc_id, str(user.id), data.decision, data.comments, previous_decision)
    )

    new_stage = cc["stage"]
    if data.decision == "interview":
        new_stage = "shortlisted"
    elif data.decision == "final_interview":
        new_stage = "shortlisted"
    elif data.decision == "reject":
        new_stage = "rejected"
    elif data.decision == "approve":
        new_stage = "approved"
    elif data.decision == "hold":
        new_stage = cc["stage"]

    execute(
        """UPDATE campaign_candidates SET final_decision = %s, decided_by = %s, decided_at = NOW(),
           stage = %s, updated_at = NOW() WHERE id = %s""",
        (data.decision, str(user.id), new_stage, cc_id)
    )

    _log_audit(str(user.organization_id), str(user.id), "campaign_candidate", cc_id,
               "decision_made", {"decision": data.decision, "previous": previous_decision, "comments": data.comments, "campaign_id": campaign_id})

    return decision


@router.get("/{campaign_id}/approvals")
async def list_approvals(campaign_id: str, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    approvals = fetch_all(
        """SELECT ad.*, u.name as decided_by_name, u.email as decided_by_email,
           c.name as candidate_name, c.email as candidate_email,
           cc.stage, cc.campaign_role_id
           FROM approval_decisions ad
           JOIN campaign_candidates cc ON cc.id = ad.campaign_candidate_id
           JOIN candidates c ON c.id = cc.candidate_id
           JOIN users u ON u.id = ad.decided_by
           WHERE cc.campaign_id = %s
           ORDER BY ad.created_at DESC""",
        (campaign_id,)
    )
    return approvals


@router.get("/{campaign_id}/audit")
async def get_audit_log(campaign_id: str, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id, organization_id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    logs = fetch_all(
        """SELECT al.*, u.name as actor_name, u.email as actor_email
           FROM audit_log al
           LEFT JOIN users u ON u.id = al.actor_id
           WHERE al.organization_id = %s
           AND al.entity_type IN ('campaign', 'campaign_role', 'campaign_candidate', 'workflow', 'screening')
           AND (al.metadata->>'campaign_id' = %s OR al.entity_id::text = %s)
           ORDER BY al.created_at DESC
           LIMIT 200""",
        (str(campaign["organization_id"]), campaign_id, campaign_id)
    )
    return logs


@router.post("/{campaign_id}/screen")
async def run_screening(campaign_id: str, data: BulkScreenRequest, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    query = """SELECT cc.*, c.name, c.email, c.parsed_status,
               cp.years_experience, cp.skills_json, cp.tools_json, cp.education_json,
               cr.skills_required as role_skills_required, cr.experience_min, cr.experience_max,
               cr.screening_thresholds, cr.discipline
               FROM campaign_candidates cc
               JOIN candidates c ON c.id = cc.candidate_id
               LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.id
               JOIN campaign_roles cr ON cr.id = cc.campaign_role_id
               WHERE cc.campaign_id = %s AND cc.stage IN ('sourced', 'cv_parsed')"""
    params = [campaign_id]

    if data.campaign_role_id:
        query += " AND cc.campaign_role_id = %s"
        params.append(data.campaign_role_id)

    candidates = fetch_all(query, tuple(params))

    results = {"passed": 0, "conditional": 0, "rejected": 0, "skipped": 0}

    for cc in candidates:
        if cc["parsed_status"] != "parsed":
            results["skipped"] += 1
            continue

        decision, reason, rules = _apply_screening_rules(cc)

        execute_returning(
            """INSERT INTO screening_results (campaign_candidate_id, rules_applied, decision, decision_reason)
               VALUES (%s, %s, %s, %s) RETURNING id""",
            (str(cc["id"]), json.dumps(rules), decision, reason)
        )

        new_stage = "screened" if decision != "reject" else "rejected"
        execute(
            """UPDATE campaign_candidates SET screening_decision = %s, stage = %s, updated_at = NOW()
               WHERE id = %s""",
            (decision, new_stage, str(cc["id"]))
        )

        results[{"pass": "passed", "conditional": "conditional", "reject": "rejected"}.get(decision, "skipped")] += 1

    _log_audit(str(user.organization_id), str(user.id), "campaign", campaign_id,
               "screening_run", results)

    return {"screening_complete": True, "results": results}


def _apply_screening_rules(cc: dict) -> tuple:
    rules = []
    score = 0
    max_score = 0

    years = cc.get("years_experience") or 0
    exp_min = cc.get("experience_min", 0) or 0
    exp_max = cc.get("experience_max", 99) or 99

    max_score += 30
    if years >= exp_min:
        if years <= exp_max:
            score += 30
            rules.append({"rule": "experience_range", "result": "pass", "detail": f"{years} years within {exp_min}-{exp_max} range"})
        else:
            score += 25
            rules.append({"rule": "experience_range", "result": "pass", "detail": f"{years} years exceeds range (overqualified check)"})
    else:
        gap = exp_min - years
        if gap <= 2:
            score += 15
            rules.append({"rule": "experience_range", "result": "conditional", "detail": f"{years} years, {gap} years below minimum {exp_min}"})
        else:
            rules.append({"rule": "experience_range", "result": "fail", "detail": f"{years} years, significantly below minimum {exp_min}"})

    role_skills = cc.get("role_skills_required", [])
    if isinstance(role_skills, str):
        try:
            role_skills = json.loads(role_skills)
        except (json.JSONDecodeError, TypeError):
            role_skills = []

    cand_skills = cc.get("skills_json", [])
    if isinstance(cand_skills, str):
        try:
            cand_skills = json.loads(cand_skills)
        except (json.JSONDecodeError, TypeError):
            cand_skills = []

    cand_tools = cc.get("tools_json", [])
    if isinstance(cand_tools, str):
        try:
            cand_tools = json.loads(cand_tools)
        except (json.JSONDecodeError, TypeError):
            cand_tools = []

    all_cand = [s.lower() for s in (cand_skills + cand_tools) if isinstance(s, str)]

    if role_skills:
        max_score += 40
        matched = []
        missing = []
        for skill in role_skills:
            skill_lower = skill.lower()
            if any(skill_lower in cs or cs in skill_lower for cs in all_cand):
                matched.append(skill)
            else:
                missing.append(skill)

        match_pct = len(matched) / len(role_skills) * 100 if role_skills else 0
        skill_score = min(match_pct * 0.4, 40)
        score += skill_score

        rules.append({
            "rule": "skill_match",
            "result": "pass" if match_pct >= 60 else ("conditional" if match_pct >= 30 else "fail"),
            "detail": f"Matched {len(matched)}/{len(role_skills)} skills ({match_pct:.0f}%)",
            "matched": matched,
            "missing": missing
        })
    else:
        max_score += 40
        score += 20

    max_score += 30
    education = cc.get("education_json", [])
    if isinstance(education, str):
        try:
            education = json.loads(education)
        except (json.JSONDecodeError, TypeError):
            education = []

    if education:
        score += 20
        rules.append({"rule": "education_check", "result": "pass", "detail": f"Education records found: {len(education)}"})
    else:
        score += 5
        rules.append({"rule": "education_check", "result": "conditional", "detail": "No education records found"})

    overall_pct = (score / max_score * 100) if max_score > 0 else 0

    if overall_pct >= 65:
        decision = "pass"
        reason = f"Screening score {overall_pct:.0f}% - meets requirements"
    elif overall_pct >= 40:
        decision = "conditional"
        reason = f"Screening score {overall_pct:.0f}% - partial match, manual review recommended"
    else:
        decision = "reject"
        reason = f"Screening score {overall_pct:.0f}% - does not meet minimum requirements"

    return decision, reason, rules


@router.get("/{campaign_id}/export")
async def export_campaign(campaign_id: str, user=Depends(require_permission("export_data"))):
    campaign = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    roles = fetch_all(
        "SELECT * FROM campaign_roles WHERE campaign_id = %s ORDER BY created_at",
        (campaign_id,)
    )

    candidates = fetch_all(
        """SELECT cc.*, c.name, c.email, c.parsed_status,
           cp.years_experience, cp.skills_json, cp.last_employer, cp.last_position,
           ps.final_potential_score, ps.technical_score, ps.cognitive_score,
           ps.behavioral_alignment, ps.experience_depth,
           cr.title as role_title, cr.discipline
           FROM campaign_candidates cc
           JOIN candidates c ON c.id = cc.candidate_id
           LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.id
           LEFT JOIN potential_scores ps ON ps.candidate_id = c.id
           JOIN campaign_roles cr ON cr.id = cc.campaign_role_id
           WHERE cc.campaign_id = %s
           ORDER BY cr.title, COALESCE(ps.final_potential_score, 0) DESC""",
        (campaign_id,)
    )

    export_data = {
        "campaign": {
            "name": campaign["name"],
            "project": campaign.get("project_name"),
            "location": campaign.get("location"),
            "business_unit": campaign.get("business_unit"),
            "status": campaign["status"],
        },
        "roles": [{
            "title": r["title"],
            "discipline": r.get("discipline"),
            "hires_needed": r.get("hires_needed", 1),
        } for r in roles],
        "candidates": [{
            "name": c["name"],
            "email": c["email"],
            "role": c.get("role_title"),
            "discipline": c.get("discipline"),
            "stage": c["stage"],
            "screening_decision": c.get("screening_decision"),
            "final_decision": c.get("final_decision"),
            "years_experience": c.get("years_experience"),
            "last_employer": c.get("last_employer"),
            "last_position": c.get("last_position"),
            "technical_score": c.get("technical_score"),
            "cognitive_score": c.get("cognitive_score"),
            "behavioral_alignment": c.get("behavioral_alignment"),
            "experience_depth": c.get("experience_depth"),
            "final_score": c.get("final_potential_score"),
        } for c in candidates],
    }

    return export_data


@router.post("/{campaign_id}/score-candidates")
async def score_campaign_candidates(campaign_id: str, data: BulkScreenRequest, user=Depends(require_permission("score_candidates"))):
    from backend.services.scoring_engine import compute_potential_score

    campaign = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    query = """SELECT cc.id, cc.candidate_id, c.parsed_status
               FROM campaign_candidates cc
               JOIN candidates c ON c.id = cc.candidate_id
               WHERE cc.campaign_id = %s AND cc.stage IN ('screened', 'assessed')
               AND c.parsed_status = 'parsed'"""
    params = [campaign_id]
    if data.campaign_role_id:
        query += " AND cc.campaign_role_id = %s"
        params.append(data.campaign_role_id)

    to_score = fetch_all(query, tuple(params))

    scored = 0
    errors = 0
    for cc in to_score:
        try:
            result = await compute_potential_score(str(cc["candidate_id"]))
            score_summary = {
                "technical": result.get("technical_score"),
                "cognitive": result.get("cognitive_score"),
                "behavioral": result.get("behavioral_alignment"),
                "experience": result.get("experience_depth"),
                "final": result.get("final_potential_score"),
            }
            execute(
                """UPDATE campaign_candidates SET stage = 'scored', score_summary = %s, updated_at = NOW()
                   WHERE id = %s""",
                (json.dumps(score_summary), str(cc["id"]))
            )
            scored += 1
        except Exception:
            errors += 1

    _log_audit(str(user.organization_id), str(user.id), "campaign", campaign_id,
               "bulk_scoring", {"scored": scored, "errors": errors})

    return {"scored": scored, "errors": errors}


@router.post("/{campaign_id}/auto-shortlist")
async def auto_shortlist(campaign_id: str, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    scored_candidates = fetch_all(
        """SELECT cc.id, cc.candidate_id, cc.score_summary, cc.campaign_role_id,
           ps.final_potential_score
           FROM campaign_candidates cc
           LEFT JOIN potential_scores ps ON ps.candidate_id = cc.candidate_id
           WHERE cc.campaign_id = %s AND cc.stage = 'scored'
           ORDER BY COALESCE(ps.final_potential_score, 0) DESC""",
        (campaign_id,)
    )

    shortlisted = 0
    for cc in scored_candidates:
        score = cc.get("final_potential_score") or 0
        if score >= 55:
            execute(
                "UPDATE campaign_candidates SET stage = 'shortlisted', updated_at = NOW() WHERE id = %s",
                (str(cc["id"]),)
            )
            shortlisted += 1

    _log_audit(str(user.organization_id), str(user.id), "campaign", campaign_id,
               "auto_shortlist", {"shortlisted": shortlisted, "total_scored": len(scored_candidates)})

    return {"shortlisted": shortlisted, "total_scored": len(scored_candidates)}


class SkillCreate(BaseModel):
    name: str
    category: Optional[str] = None

class RoleSkillAssign(BaseModel):
    skill_id: str
    weight: int = 3

class DecisionLogCreate(BaseModel):
    action: str
    comment: Optional[str] = None
    metadata: Optional[dict] = None

class OutcomeRecord(BaseModel):
    campaign_candidate_id: str
    interviewed: bool = False
    hired: bool = False
    performance_band: Optional[str] = None
    notes: Optional[str] = None


@router.post("/skills")
async def create_skill(data: SkillCreate, user=Depends(require_permission("manage_campaigns"))):
    existing = fetch_one(
        "SELECT id FROM skills WHERE LOWER(name) = LOWER(%s) AND (category = %s OR (%s IS NULL AND category IS NULL))",
        (data.name, data.category, data.category)
    )
    if existing:
        return existing

    skill = execute_returning(
        "INSERT INTO skills (name, category) VALUES (%s, %s) RETURNING *",
        (data.name, data.category)
    )
    return skill


@router.get("/skills")
async def list_skills(category: str = None, q: str = None, user=Depends(get_current_user_dep)):
    query = "SELECT * FROM skills WHERE 1=1"
    params = []

    if category:
        query += " AND category = %s"
        params.append(category)
    if q:
        query += " AND LOWER(name) LIKE LOWER(%s)"
        params.append(f"%{q}%")

    query += " ORDER BY category NULLS LAST, name"
    return fetch_all(query, tuple(params) if params else None)


@router.post("/{campaign_id}/roles/{role_id}/skills")
async def assign_skill_to_role(campaign_id: str, role_id: str, data: RoleSkillAssign, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    role = fetch_one("SELECT id FROM campaign_roles WHERE id = %s AND campaign_id = %s", (role_id, campaign_id))
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    rs = execute_returning(
        """INSERT INTO role_skills (role_id, skill_id, weight)
           VALUES (%s, %s, %s)
           ON CONFLICT (role_id, skill_id) DO UPDATE SET weight = EXCLUDED.weight
           RETURNING *""",
        (role_id, data.skill_id, data.weight)
    )
    return rs


@router.get("/{campaign_id}/roles/{role_id}/skills")
async def list_role_skills(campaign_id: str, role_id: str, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    skills = fetch_all(
        """SELECT rs.*, s.name as skill_name, s.category as skill_category
           FROM role_skills rs
           JOIN skills s ON s.id = rs.skill_id
           WHERE rs.role_id = %s
           ORDER BY rs.weight DESC, s.name""",
        (role_id,)
    )
    return skills


@router.delete("/{campaign_id}/roles/{role_id}/skills/{skill_id}")
async def remove_skill_from_role(campaign_id: str, role_id: str, skill_id: str, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    execute("DELETE FROM role_skills WHERE role_id = %s AND skill_id = %s", (role_id, skill_id))
    return {"success": True}


@router.get("/{campaign_id}/candidates/{cc_id}/skill-profile")
async def get_candidate_skill_profile(campaign_id: str, cc_id: str, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    cc = fetch_one("SELECT * FROM campaign_candidates WHERE id = %s AND campaign_id = %s", (cc_id, campaign_id))
    if not cc:
        raise HTTPException(status_code=404, detail="Campaign candidate not found")

    signals = fetch_all(
        """SELECT css.*, s.name as skill_name, s.category as skill_category
           FROM candidate_skill_signals css
           JOIN skills s ON s.id = css.skill_id
           WHERE css.candidate_id = %s
           ORDER BY css.strength DESC""",
        (str(cc["candidate_id"]),)
    )

    profile = fetch_all(
        """SELECT csp.*, s.name as skill_name, s.category as skill_category
           FROM candidate_skill_profiles csp
           JOIN skills s ON s.id = csp.skill_id
           WHERE csp.candidate_id = %s
           ORDER BY csp.final_score DESC""",
        (str(cc["candidate_id"]),)
    )

    role_skills = []
    if cc.get("campaign_role_id"):
        role_skills = fetch_all(
            """SELECT rs.*, s.name as skill_name, s.category as skill_category
               FROM role_skills rs
               JOIN skills s ON s.id = rs.skill_id
               WHERE rs.role_id = %s
               ORDER BY rs.weight DESC""",
            (str(cc["campaign_role_id"]),)
        )

    role_fit = None
    if role_skills and cc.get("campaign_role_id"):
        try:
            from backend.services.skill_graph_service import compute_role_fit_score
            role_fit = compute_role_fit_score(str(cc["candidate_id"]), str(cc["campaign_role_id"]))
        except Exception:
            pass

    return {
        "signals": signals,
        "profile": profile,
        "role_skills": role_skills,
        "role_fit": role_fit
    }


@router.post("/{campaign_id}/candidates/{cc_id}/compute-skills")
async def compute_candidate_skills(campaign_id: str, cc_id: str, user=Depends(require_permission("score_candidates"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    cc = fetch_one("SELECT * FROM campaign_candidates WHERE id = %s AND campaign_id = %s", (cc_id, campaign_id))
    if not cc:
        raise HTTPException(status_code=404, detail="Campaign candidate not found")

    try:
        from backend.services.skill_graph_service import normalize_cv_skills_to_ids, aggregate_skill_scores

        profile = fetch_one(
            "SELECT skills_json, tools_json FROM candidate_profiles WHERE candidate_id = %s",
            (str(cc["candidate_id"]),)
        )

        skills_list = []
        if profile:
            for key in ["skills_json", "tools_json"]:
                val = profile.get(key, [])
                if isinstance(val, str):
                    try:
                        val = json.loads(val)
                    except (json.JSONDecodeError, TypeError):
                        val = []
                if isinstance(val, list):
                    skills_list.extend([s for s in val if isinstance(s, str)])

        if skills_list:
            normalize_cv_skills_to_ids(str(cc["candidate_id"]), skills_list)

        aggregate_skill_scores(str(cc["candidate_id"]))
        return {"success": True, "message": "Skill profile computed", "skills_found": len(skills_list)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to compute skills: {str(e)}")


@router.post("/{campaign_id}/candidates/{cc_id}/decision")
async def log_decision(campaign_id: str, cc_id: str, data: DecisionLogCreate, user=Depends(require_permission("approve_candidates"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    cc = fetch_one("SELECT * FROM campaign_candidates WHERE id = %s AND campaign_id = %s", (cc_id, campaign_id))
    if not cc:
        raise HTTPException(status_code=404, detail="Campaign candidate not found")

    log = execute_returning(
        """INSERT INTO decision_log (campaign_candidate_id, candidate_id, action, user_id, comment, metadata)
           VALUES (%s, %s, %s, %s, %s, %s) RETURNING *""",
        (cc_id, str(cc["candidate_id"]), data.action, str(user.id), data.comment, json.dumps(data.metadata or {}))
    )

    _log_audit(str(user.organization_id), str(user.id), "campaign_candidate", cc_id,
               "decision_logged", {"action": data.action, "comment": data.comment})

    return log


@router.get("/{campaign_id}/candidates/{cc_id}/decisions")
async def get_decisions(campaign_id: str, cc_id: str, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    decisions = fetch_all(
        """SELECT dl.*, u.name as user_name, u.email as user_email
           FROM decision_log dl
           LEFT JOIN users u ON u.id = dl.user_id
           WHERE dl.campaign_candidate_id = %s
           ORDER BY dl.created_at DESC""",
        (cc_id,)
    )
    return decisions


@router.post("/{campaign_id}/roles/{role_id}/bulk-upload")
async def bulk_csv_upload(campaign_id: str, role_id: str, file: UploadFile = File(...), user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    role = fetch_one("SELECT * FROM campaign_roles WHERE id = %s AND campaign_id = %s", (role_id, campaign_id))
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="CSV file too large (max 5MB)")
    text = content.decode("utf-8-sig")

    sample = text[:500]
    if "\t" in sample and "," not in sample.split("\n")[0]:
        delimiter = "\t"
    elif ";" in sample and "," not in sample.split("\n")[0]:
        delimiter = ";"
    else:
        delimiter = ","

    reader = csv.DictReader(io.StringIO(text), delimiter=delimiter)

    added = []
    skipped = []

    def _get_field(row, *keys):
        for k in keys:
            val = row.get(k)
            if val and val.strip():
                return val.strip()
        for k in row:
            for target in keys:
                if k.strip().lower() == target.lower():
                    val = row[k]
                    if val and val.strip():
                        return val.strip()
        return ""

    for row in reader:
        name = _get_field(row, "name", "Name", "NAME", "full_name", "Full Name", "candidate_name", "Candidate Name")
        email = _get_field(row, "email", "Email", "EMAIL", "email_address", "Email Address", "e-mail")
        phone = _get_field(row, "phone", "Phone", "PHONE", "phone_number", "Phone Number", "mobile", "Mobile")

        if not name or not email:
            skipped.append({"name": name, "email": email, "reason": "missing name or email"})
            continue

        email = email.lower()

        existing_candidate = fetch_one(
            "SELECT id FROM candidates WHERE LOWER(email) = %s AND organization_id = %s",
            (email, str(user.organization_id))
        )

        if existing_candidate:
            cand_id = str(existing_candidate["id"])
        else:
            new_cand = execute_returning(
                """INSERT INTO candidates (name, email, organization_id, job_posting_id, parsed_status)
                   VALUES (%s, %s, %s, %s, 'pending') RETURNING id""",
                (name, email, str(user.organization_id),
                 str(role["job_posting_id"]) if role.get("job_posting_id") else None)
            )
            cand_id = str(new_cand["id"])

        existing_cc = fetch_one(
            "SELECT id FROM campaign_candidates WHERE campaign_role_id = %s AND candidate_id = %s",
            (role_id, cand_id)
        )

        if existing_cc:
            skipped.append({"name": name, "email": email, "reason": "already in campaign"})
            continue

        intake_token = secrets.token_urlsafe(32)

        cc = execute_returning(
            """INSERT INTO campaign_candidates (campaign_id, campaign_role_id, candidate_id, stage, status, intake_token)
               VALUES (%s, %s, %s, 'sourced', 'active', %s) RETURNING id""",
            (campaign_id, role_id, cand_id, intake_token)
        )
        added.append({
            "campaign_candidate_id": str(cc["id"]),
            "candidate_id": cand_id,
            "name": name,
            "email": email,
            "intake_token": intake_token
        })

    _log_audit(str(user.organization_id), str(user.id), "campaign_role", role_id,
               "bulk_csv_upload", {"added": len(added), "skipped": len(skipped)})

    return {"added": len(added), "skipped": len(skipped), "candidates": added, "skipped_details": skipped}


@router.get("/{campaign_id}/export-csv")
async def export_campaign_csv(campaign_id: str, stage: str = None, user=Depends(require_permission("export_data"))):
    campaign = fetch_one(
        "SELECT * FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    query = """SELECT cc.stage, cc.screening_decision, cc.final_decision,
               c.name, c.email,
               cp.years_experience, cp.last_employer, cp.last_position,
               ps.final_potential_score, ps.technical_score, ps.cognitive_score,
               ps.behavioral_alignment, ps.experience_depth,
               cr.title as role_title
               FROM campaign_candidates cc
               JOIN candidates c ON c.id = cc.candidate_id
               LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.id
               LEFT JOIN potential_scores ps ON ps.candidate_id = c.id
               LEFT JOIN campaign_roles cr ON cr.id = cc.campaign_role_id
               WHERE cc.campaign_id = %s"""
    params = [campaign_id]

    if stage:
        query += " AND cc.stage = %s"
        params.append(stage)

    query += " ORDER BY cr.title, COALESCE(ps.final_potential_score, 0) DESC"
    candidates = fetch_all(query, tuple(params))

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Name", "Email", "Role", "Stage", "Screening", "Final Decision",
        "Years Exp", "Last Employer", "Last Position",
        "Technical", "Cognitive", "Behavioral", "Experience", "Overall Score"
    ])

    for c in candidates:
        writer.writerow([
            c.get("name", ""),
            c.get("email", ""),
            c.get("role_title", ""),
            c.get("stage", ""),
            c.get("screening_decision", ""),
            c.get("final_decision", ""),
            c.get("years_experience", ""),
            c.get("last_employer", ""),
            c.get("last_position", ""),
            c.get("technical_score", ""),
            c.get("cognitive_score", ""),
            c.get("behavioral_alignment", ""),
            c.get("experience_depth", ""),
            c.get("final_potential_score", ""),
        ])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=campaign_{campaign_id}_export.csv"}
    )


@router.post("/{campaign_id}/outcomes")
async def record_outcome(campaign_id: str, data: OutcomeRecord, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    cc = fetch_one(
        "SELECT * FROM campaign_candidates WHERE id = %s AND campaign_id = %s",
        (data.campaign_candidate_id, campaign_id)
    )
    if not cc:
        raise HTTPException(status_code=404, detail="Campaign candidate not found")

    outcome = execute_returning(
        """INSERT INTO candidate_outcomes (campaign_candidate_id, candidate_id, campaign_id, interviewed, hired, performance_band, notes, recorded_by)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
           RETURNING *""",
        (data.campaign_candidate_id, str(cc["candidate_id"]), campaign_id,
         data.interviewed, data.hired, data.performance_band, data.notes, str(user.id))
    )

    predicted = cc.get("final_decision") or cc.get("screening_decision") or "unknown"
    final = "hired" if data.hired else ("interviewed" if data.interviewed else "not_progressed")
    mismatch = (predicted in ("interview", "approve") and not data.interviewed) or \
               (predicted in ("reject",) and data.hired)

    execute_returning(
        """INSERT INTO calibration_log (campaign_id, candidate_id, predicted_decision, final_decision, mismatch_flag)
           VALUES (%s, %s, %s, %s, %s) RETURNING id""",
        (campaign_id, str(cc["candidate_id"]), predicted, final, mismatch)
    )

    _log_audit(str(user.organization_id), str(user.id), "campaign_candidate", data.campaign_candidate_id,
               "outcome_recorded", {"hired": data.hired, "interviewed": data.interviewed})

    return outcome


@router.get("/{campaign_id}/outcomes")
async def list_outcomes(campaign_id: str, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    outcomes = fetch_all(
        """SELECT co.*, c.name as candidate_name, c.email as candidate_email,
           u.name as recorded_by_name
           FROM candidate_outcomes co
           JOIN campaign_candidates cc ON cc.id = co.campaign_candidate_id
           JOIN candidates c ON c.id = cc.candidate_id
           LEFT JOIN users u ON u.id = co.recorded_by
           WHERE co.campaign_id = %s
           ORDER BY co.created_at DESC""",
        (campaign_id,)
    )
    return outcomes


@router.get("/{campaign_id}/calibration")
async def get_calibration(campaign_id: str, user=Depends(get_current_user_dep)):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    logs = fetch_all(
        """SELECT cl.*, c.name as candidate_name
           FROM calibration_log cl
           LEFT JOIN candidates c ON c.id = cl.candidate_id
           WHERE cl.campaign_id = %s
           ORDER BY cl.created_at DESC""",
        (campaign_id,)
    )

    total = len(logs)
    mismatches = sum(1 for l in logs if l.get("mismatch_flag"))
    mismatch_rate = (mismatches / total * 100) if total > 0 else 0

    hired_count = sum(1 for l in logs if l.get("final_decision") == "hired")
    interviewed_count = sum(1 for l in logs if l.get("final_decision") == "interviewed")

    return {
        "logs": logs,
        "summary": {
            "total_outcomes": total,
            "mismatches": mismatches,
            "mismatch_rate": round(mismatch_rate, 1),
            "hired": hired_count,
            "interviewed": interviewed_count,
            "model_version": "v1"
        }
    }


@router.post("/{campaign_id}/roles/{role_id}/sync-candidates")
async def sync_role_candidates(campaign_id: str, role_id: str, user=Depends(require_permission("manage_campaigns"))):
    campaign = fetch_one(
        "SELECT id FROM campaigns WHERE id = %s AND organization_id = %s",
        (campaign_id, str(user.organization_id))
    )
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    role = fetch_one(
        "SELECT id, job_posting_id FROM campaign_roles WHERE id = %s AND campaign_id = %s",
        (role_id, campaign_id)
    )
    if not role or not role.get("job_posting_id"):
        raise HTTPException(status_code=404, detail="Role not found or has no job posting")

    from backend.database import CANDIDATE_COLS
    candidates = fetch_all(
        f"SELECT {CANDIDATE_COLS} FROM candidates WHERE job_posting_id = %s AND organization_id = %s",
        (str(role["job_posting_id"]), str(user.organization_id))
    )

    synced = 0
    for c in candidates:
        existing = fetch_one(
            "SELECT id FROM campaign_candidates WHERE campaign_role_id = %s AND candidate_id = %s",
            (role_id, str(c["id"]))
        )
        if not existing:
            execute(
                """INSERT INTO campaign_candidates (campaign_id, campaign_role_id, candidate_id, stage, status)
                   VALUES (%s, %s, %s, 'sourced', 'active')""",
                (campaign_id, role_id, str(c["id"]))
            )
            synced += 1

    return {"synced": synced, "total_found": len(candidates)}
