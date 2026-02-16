import secrets
import logging
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional
from backend.database import fetch_one, fetch_all, execute_returning, execute
from backend.deps import get_current_user_dep
from backend.services.auth_service import hash_password
from backend.services.email_service import send_invitation_email, is_smtp_configured

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/team", tags=["team"])


class TeamInvite(BaseModel):
    email: str
    name: str
    role: str = "section_head"
    job_posting_ids: list[str] = []


class TeamMemberUpdate(BaseModel):
    role: Optional[str] = None
    job_posting_ids: Optional[list[str]] = None


def ensure_team_tables():
    execute("""
        CREATE TABLE IF NOT EXISTS team_invitations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID REFERENCES organizations(id),
            email VARCHAR(255) NOT NULL,
            name VARCHAR(255),
            role VARCHAR(50) DEFAULT 'section_head',
            invited_by UUID REFERENCES users(id),
            token VARCHAR(255) UNIQUE NOT NULL,
            status VARCHAR(20) DEFAULT 'pending',
            job_posting_ids TEXT[] DEFAULT '{}',
            created_at TIMESTAMPTZ DEFAULT NOW(),
            expires_at TIMESTAMPTZ
        )
    """)
    execute("""
        CREATE TABLE IF NOT EXISTS user_job_access (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID REFERENCES users(id) ON DELETE CASCADE,
            job_posting_id UUID REFERENCES job_postings(id) ON DELETE CASCADE,
            granted_by UUID REFERENCES users(id),
            created_at TIMESTAMPTZ DEFAULT NOW(),
            UNIQUE(user_id, job_posting_id)
        )
    """)


try:
    ensure_team_tables()
except Exception as e:
    import logging
    logging.warning(f"Team tables creation skipped (may already exist): {e}")


@router.post("/invite")
async def invite_team_member(data: TeamInvite, request: Request, user=Depends(get_current_user_dep)):
    if user.role not in ("admin", "hiring_manager"):
        raise HTTPException(status_code=403, detail="Only admins and hiring managers can invite team members")

    if not user.organization_id:
        raise HTTPException(status_code=400, detail="You must belong to an organization")

    existing = fetch_one(
        "SELECT id FROM users WHERE email = %s AND organization_id = %s",
        (data.email, str(user.organization_id))
    )
    if existing:
        raise HTTPException(status_code=400, detail="This user is already a member of your organization")

    pending = fetch_one(
        "SELECT id FROM team_invitations WHERE email = %s AND organization_id = %s AND status = 'pending'",
        (data.email, str(user.organization_id))
    )
    if pending:
        raise HTTPException(status_code=400, detail="An invitation is already pending for this email")

    token = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(days=7)

    org = fetch_one("SELECT name FROM organizations WHERE id = %s", (str(user.organization_id),))
    org_name = org["name"] if org else "your organization"

    invitation = execute_returning(
        """INSERT INTO team_invitations (organization_id, email, name, role, invited_by, token, status, job_posting_ids, expires_at)
           VALUES (%s, %s, %s, %s, %s, %s, 'pending', %s, %s)
           RETURNING id, email, name, role, status, token, created_at, expires_at, job_posting_ids""",
        (str(user.organization_id), data.email, data.name, data.role,
         str(user.id), token, data.job_posting_ids, expires)
    )

    email_sent = False
    if is_smtp_configured():
        try:
            forwarded_host = request.headers.get("x-forwarded-host", "")
            proto = request.headers.get("x-forwarded-proto", "https")
            host = forwarded_host or request.headers.get("host", "localhost:5000")
            import os
            base_url = os.environ.get("APP_BASE_URL", f"{proto}://{host}")
            invite_link = f"{base_url}/join/{token}"

            send_invitation_email(
                to_email=data.email,
                invitee_name=data.name,
                inviter_name=user.name or "A team admin",
                organization_name=org_name,
                role=data.role,
                invite_link=invite_link,
            )
            email_sent = True
        except Exception as e:
            logger.error(f"Failed to send invitation email: {e}")

    return {
        "id": str(invitation["id"]),
        "email": invitation["email"],
        "name": invitation["name"],
        "role": invitation["role"],
        "status": invitation["status"],
        "invite_link": f"/join/{token}",
        "expires_at": invitation["expires_at"].isoformat() if invitation["expires_at"] else None,
        "job_posting_ids": invitation.get("job_posting_ids", []),
        "inviter_name": user.name or "A team admin",
        "organization_name": org_name,
        "email_sent": email_sent,
        "smtp_configured": is_smtp_configured()
    }


@router.post("/invitations/{invitation_id}/resend-email")
async def resend_invitation_email(invitation_id: str, request: Request, user=Depends(get_current_user_dep)):
    if user.role not in ("admin", "hiring_manager"):
        raise HTTPException(status_code=403, detail="Only admins and hiring managers can send invitation emails")

    if not is_smtp_configured():
        raise HTTPException(status_code=400, detail="Email is not configured. Set SMTP_EMAIL and SMTP_PASSWORD.")

    invitation = fetch_one(
        "SELECT * FROM team_invitations WHERE id = %s AND organization_id = %s AND status = 'pending'",
        (invitation_id, str(user.organization_id))
    )
    if not invitation:
        raise HTTPException(status_code=404, detail="Invitation not found")

    org = fetch_one("SELECT name FROM organizations WHERE id = %s", (str(user.organization_id),))
    org_name = org["name"] if org else "your organization"

    forwarded_host = request.headers.get("x-forwarded-host", "")
    proto = request.headers.get("x-forwarded-proto", "https")
    host = forwarded_host or request.headers.get("host", "localhost:5000")
    import os
    base_url = os.environ.get("APP_BASE_URL", f"{proto}://{host}")
    invite_link = f"{base_url}/join/{invitation['token']}"

    try:
        send_invitation_email(
            to_email=invitation["email"],
            invitee_name=invitation["name"],
            inviter_name=user.name or "A team admin",
            organization_name=org_name,
            role=invitation["role"],
            invite_link=invite_link,
        )
        return {"success": True, "message": "Invitation email sent"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


@router.get("/members")
async def list_team_members(user=Depends(get_current_user_dep)):
    if not user.organization_id:
        raise HTTPException(status_code=400, detail="You must belong to an organization")

    members = fetch_all(
        """SELECT u.id, u.email, u.name, u.role, u.created_at,
                  COALESCE(array_agg(DISTINCT uja.job_posting_id) FILTER (WHERE uja.job_posting_id IS NOT NULL), '{}') as job_posting_ids,
                  COALESCE(array_agg(DISTINCT jp.title) FILTER (WHERE jp.title IS NOT NULL), '{}') as job_titles
           FROM users u
           LEFT JOIN user_job_access uja ON u.id = uja.user_id
           LEFT JOIN job_postings jp ON uja.job_posting_id = jp.id
           WHERE u.organization_id = %s AND u.id != %s
           GROUP BY u.id, u.email, u.name, u.role, u.created_at
           ORDER BY u.created_at DESC""",
        (str(user.organization_id), str(user.id))
    )

    return [
        {
            "id": str(m["id"]),
            "email": m["email"],
            "name": m["name"],
            "role": m["role"],
            "created_at": m["created_at"].isoformat() if m["created_at"] else None,
            "job_posting_ids": [str(j) for j in m["job_posting_ids"]] if m["job_posting_ids"] else [],
            "job_titles": m["job_titles"] or []
        }
        for m in members
    ]


@router.get("/invitations")
async def list_invitations(user=Depends(get_current_user_dep)):
    if not user.organization_id:
        raise HTTPException(status_code=400, detail="You must belong to an organization")

    invitations = fetch_all(
        """SELECT ti.id, ti.email, ti.name, ti.role, ti.status, ti.token, ti.created_at, ti.expires_at, ti.job_posting_ids,
                  inv.name as invited_by_name,
                  o.name as organization_name
           FROM team_invitations ti
           LEFT JOIN users inv ON ti.invited_by = inv.id
           LEFT JOIN organizations o ON ti.organization_id = o.id
           WHERE ti.organization_id = %s
           ORDER BY ti.created_at DESC""",
        (str(user.organization_id),)
    )

    return [
        {
            "id": str(inv["id"]),
            "email": inv["email"],
            "name": inv["name"],
            "role": inv["role"],
            "status": inv["status"],
            "token": inv["token"],
            "invited_by_name": inv["invited_by_name"],
            "organization_name": inv["organization_name"],
            "created_at": inv["created_at"].isoformat() if inv["created_at"] else None,
            "expires_at": inv["expires_at"].isoformat() if inv["expires_at"] else None,
            "job_posting_ids": [str(j) for j in inv["job_posting_ids"]] if inv["job_posting_ids"] else []
        }
        for inv in invitations
    ]


@router.delete("/invitations/{invitation_id}")
async def revoke_invitation(invitation_id: str, user=Depends(get_current_user_dep)):
    if user.role not in ("admin", "hiring_manager"):
        raise HTTPException(status_code=403, detail="Only admins can revoke invitations")

    execute(
        "UPDATE team_invitations SET status = 'revoked' WHERE id = %s AND organization_id = %s",
        (invitation_id, str(user.organization_id))
    )
    return {"status": "revoked"}


@router.put("/members/{member_id}/access")
async def update_member_access(member_id: str, data: TeamMemberUpdate, user=Depends(get_current_user_dep)):
    if user.role not in ("admin", "hiring_manager"):
        raise HTTPException(status_code=403, detail="Only admins can manage team access")

    member = fetch_one(
        "SELECT id FROM users WHERE id = %s AND organization_id = %s",
        (member_id, str(user.organization_id))
    )
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")

    if data.role:
        execute("UPDATE users SET role = %s WHERE id = %s", (data.role, member_id))

    if data.job_posting_ids is not None:
        execute("DELETE FROM user_job_access WHERE user_id = %s", (member_id,))
        for jp_id in data.job_posting_ids:
            execute_returning(
                """INSERT INTO user_job_access (user_id, job_posting_id, granted_by)
                   VALUES (%s, %s, %s)
                   ON CONFLICT (user_id, job_posting_id) DO NOTHING
                   RETURNING id""",
                (member_id, jp_id, str(user.id))
            )

    return {"status": "updated"}


@router.delete("/members/{member_id}")
async def remove_team_member(member_id: str, user=Depends(get_current_user_dep)):
    if user.role not in ("admin", "hiring_manager"):
        raise HTTPException(status_code=403, detail="Only admins can remove team members")

    if str(user.id) == member_id:
        raise HTTPException(status_code=400, detail="You cannot remove yourself")

    member = fetch_one(
        "SELECT id FROM users WHERE id = %s AND organization_id = %s",
        (member_id, str(user.organization_id))
    )
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")

    execute("DELETE FROM user_job_access WHERE user_id = %s", (member_id,))
    execute("UPDATE users SET organization_id = NULL WHERE id = %s", (member_id,))
    return {"status": "removed"}


@router.get("/join/{token}")
async def validate_invite(token: str):
    invitation = fetch_one(
        """SELECT ti.*, o.name as organization_name
           FROM team_invitations ti
           JOIN organizations o ON ti.organization_id = o.id
           WHERE ti.token = %s AND ti.status = 'pending'""",
        (token,)
    )
    if not invitation:
        raise HTTPException(status_code=404, detail="Invalid or expired invitation")

    if invitation["expires_at"] and invitation["expires_at"].replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        execute("UPDATE team_invitations SET status = 'expired' WHERE id = %s", (str(invitation["id"]),))
        raise HTTPException(status_code=400, detail="This invitation has expired")

    return {
        "email": invitation["email"],
        "name": invitation["name"],
        "role": invitation["role"],
        "organization_name": invitation["organization_name"],
        "job_posting_ids": invitation.get("job_posting_ids", [])
    }


class JoinRequest(BaseModel):
    password: str = ""


@router.post("/join/{token}")
async def accept_invite(token: str, data: JoinRequest = JoinRequest()):
    invitation = fetch_one(
        "SELECT * FROM team_invitations WHERE token = %s AND status = 'pending'",
        (token,)
    )
    if not invitation:
        raise HTTPException(status_code=404, detail="Invalid or expired invitation")

    if invitation["expires_at"] and invitation["expires_at"].replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        execute("UPDATE team_invitations SET status = 'expired' WHERE id = %s", (str(invitation["id"]),))
        raise HTTPException(status_code=400, detail="This invitation has expired")

    existing_user = fetch_one("SELECT id FROM users WHERE email = %s", (invitation["email"],))

    if not existing_user and (not data.password or len(data.password) < 6):
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    if existing_user:
        execute(
            "UPDATE users SET organization_id = %s, role = %s WHERE id = %s",
            (str(invitation["organization_id"]), invitation["role"], str(existing_user["id"]))
        )
        if data.password and len(data.password) >= 6:
            pw_hash = hash_password(data.password)
            execute("UPDATE users SET password_hash = %s WHERE id = %s", (pw_hash, str(existing_user["id"])))
        user_id = existing_user["id"]
    else:
        pw = data.password if data.password and len(data.password) >= 6 else secrets.token_urlsafe(16)
        pw_hash = hash_password(pw)
        new_user = execute_returning(
            """INSERT INTO users (organization_id, role, email, password_hash, name)
               VALUES (%s, %s, %s, %s, %s)
               RETURNING id""",
            (str(invitation["organization_id"]), invitation["role"],
             invitation["email"], pw_hash, invitation["name"])
        )
        user_id = new_user["id"]

    if invitation.get("job_posting_ids"):
        for jp_id in invitation["job_posting_ids"]:
            execute_returning(
                """INSERT INTO user_job_access (user_id, job_posting_id, granted_by)
                   VALUES (%s, %s, %s)
                   ON CONFLICT (user_id, job_posting_id) DO NOTHING
                   RETURNING id""",
                (str(user_id), jp_id, str(invitation["invited_by"]))
            )

    execute("UPDATE team_invitations SET status = 'accepted' WHERE id = %s", (str(invitation["id"]),))

    from backend.services.auth_service import create_token
    token_str = create_token(str(user_id), invitation["role"])

    return {
        "access_token": token_str,
        "token_type": "bearer",
        "message": "Welcome to the team!"
    }
