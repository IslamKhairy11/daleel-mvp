from fastapi import HTTPException, Depends
from backend.deps import get_current_user_dep
from backend.database import fetch_one, fetch_all


ROLE_HIERARCHY = {
    "admin": 4,
    "hiring_manager": 3,
    "section_head": 2,
    "viewer": 1,
}

PERMISSIONS = {
    "manage_team": ["admin"],
    "invite_members": ["admin", "hiring_manager"],
    "manage_jobs": ["admin", "hiring_manager"],
    "create_campaigns": ["admin", "hiring_manager"],
    "manage_campaigns": ["admin", "hiring_manager"],
    "approve_candidates": ["admin", "hiring_manager", "section_head"],
    "manage_candidates": ["admin", "hiring_manager"],
    "view_candidates": ["admin", "hiring_manager", "section_head", "viewer"],
    "view_reports": ["admin", "hiring_manager", "section_head", "viewer"],
    "score_candidates": ["admin", "hiring_manager", "section_head"],
    "manage_referral_links": ["admin", "hiring_manager"],
    "view_analytics": ["admin", "hiring_manager", "section_head"],
    "export_data": ["admin", "hiring_manager"],
    "change_roles": ["admin"],
    "remove_members": ["admin"],
}


def has_permission(role: str, permission: str) -> bool:
    allowed_roles = PERMISSIONS.get(permission, [])
    return role in allowed_roles


def require_permission(permission: str):
    async def _check(user=Depends(get_current_user_dep)):
        if not has_permission(user.role, permission):
            raise HTTPException(
                status_code=403,
                detail=f"Your role '{user.role}' does not have permission for this action"
            )
        return user
    return _check


def check_job_access(user, job_posting_id: str) -> bool:
    if user.role in ("admin", "hiring_manager"):
        return True

    access = fetch_one(
        "SELECT id FROM user_job_access WHERE user_id = %s AND job_posting_id = %s",
        (str(user.id), job_posting_id)
    )
    return access is not None


def get_accessible_job_ids(user) -> list[str] | None:
    if user.role in ("admin", "hiring_manager"):
        return None

    rows = fetch_all(
        "SELECT job_posting_id FROM user_job_access WHERE user_id = %s",
        (str(user.id),)
    )
    return [str(r["job_posting_id"]) for r in rows]
