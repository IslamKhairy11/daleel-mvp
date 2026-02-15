import os
import secrets
import httpx
import urllib.parse
from fastapi import APIRouter, HTTPException, Response, Request
from fastapi.responses import RedirectResponse
from backend.database import fetch_one, execute_returning
from backend.services.auth_service import create_token, hash_password

router = APIRouter(prefix="/api/auth", tags=["oauth"])

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_OAUTH_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.environ.get("GOOGLE_OAUTH_CLIENT_SECRET", "")
LINKEDIN_CLIENT_ID = os.environ.get("LINKEDIN_CLIENT_ID", "")
LINKEDIN_CLIENT_SECRET = os.environ.get("LINKEDIN_CLIENT_SECRET", "")

_oauth_states: dict[str, str] = {}


def _get_base_url(request: Request = None):
    if request:
        host = request.headers.get("host", "")
        forwarded_host = request.headers.get("x-forwarded-host", "")
        actual_host = forwarded_host or host
        if actual_host and actual_host != "localhost:5000":
            proto = request.headers.get("x-forwarded-proto", "https")
            return f"{proto}://{actual_host}"
    domain = os.environ.get("REPLIT_DEV_DOMAIN", "")
    if domain:
        return f"https://{domain}"
    domain = os.environ.get("REPLIT_DOMAINS", "").split(",")[0].strip()
    if domain:
        return f"https://{domain}"
    return "http://localhost:5000"


def _generate_state(provider: str) -> str:
    state = secrets.token_urlsafe(32)
    _oauth_states[state] = provider
    return state


def _validate_state(state: str, expected_provider: str) -> bool:
    provider = _oauth_states.pop(state, None)
    return provider == expected_provider


@router.get("/google")
async def google_login(request: Request):
    base_url = _get_base_url(request)
    redirect_uri = f"{base_url}/api/auth/google/callback"
    state = _generate_state("google")
    params = urllib.parse.urlencode({
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "select_account",
        "state": state,
    })
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{params}")


@router.get("/google/callback")
async def google_callback(request: Request, code: str = "", error: str = "", state: str = ""):
    if error or not code:
        return RedirectResponse("/login?error=google_auth_failed")

    if not state or not _validate_state(state, "google"):
        return RedirectResponse("/login?error=invalid_state")

    base_url = _get_base_url(request)
    redirect_uri = f"{base_url}/api/auth/google/callback"

    async with httpx.AsyncClient() as client:
        token_res = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
        )

    if token_res.status_code != 200:
        return RedirectResponse("/login?error=google_token_failed")

    tokens = token_res.json()
    access_token = tokens.get("access_token")

    async with httpx.AsyncClient() as client:
        user_res = await client.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )

    if user_res.status_code != 200:
        return RedirectResponse("/login?error=google_userinfo_failed")

    user_info = user_res.json()
    email = user_info.get("email", "")
    name = user_info.get("name", "")

    if not email:
        return RedirectResponse("/login?error=no_email")

    if not name:
        name = email.split("@")[0]

    jwt_token = await _find_or_create_oauth_user(email, name, "google")
    response = RedirectResponse("/login?oauth=success")
    response.set_cookie(
        key="daleel_oauth_token",
        value=jwt_token,
        httponly=False,
        secure=True,
        samesite="lax",
        max_age=60,
        path="/",
    )
    return response


@router.get("/linkedin")
async def linkedin_login(request: Request):
    base_url = _get_base_url(request)
    redirect_uri = f"{base_url}/api/auth/linkedin/callback"
    state = _generate_state("linkedin")
    params = urllib.parse.urlencode({
        "response_type": "code",
        "client_id": LINKEDIN_CLIENT_ID,
        "redirect_uri": redirect_uri,
        "scope": "openid profile email",
        "state": state,
    })
    return RedirectResponse(f"https://www.linkedin.com/oauth/v2/authorization?{params}")


@router.get("/linkedin/callback")
async def linkedin_callback(request: Request, code: str = "", error: str = "", state: str = ""):
    if error or not code:
        return RedirectResponse("/login?error=linkedin_auth_failed")

    if not state or not _validate_state(state, "linkedin"):
        return RedirectResponse("/login?error=invalid_state")

    base_url = _get_base_url(request)
    redirect_uri = f"{base_url}/api/auth/linkedin/callback"

    async with httpx.AsyncClient() as client:
        token_res = await client.post(
            "https://www.linkedin.com/oauth/v2/accessToken",
            data={
                "grant_type": "authorization_code",
                "code": code,
                "client_id": LINKEDIN_CLIENT_ID,
                "client_secret": LINKEDIN_CLIENT_SECRET,
                "redirect_uri": redirect_uri,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )

    if token_res.status_code != 200:
        return RedirectResponse("/login?error=linkedin_token_failed")

    tokens = token_res.json()
    access_token = tokens.get("access_token")

    async with httpx.AsyncClient() as client:
        user_res = await client.get(
            "https://api.linkedin.com/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )

    if user_res.status_code != 200:
        return RedirectResponse("/login?error=linkedin_userinfo_failed")

    user_info = user_res.json()
    email = user_info.get("email", "")
    name = user_info.get("name", "")

    if not email:
        return RedirectResponse("/login?error=no_email")

    if not name:
        given = user_info.get("given_name", "")
        family = user_info.get("family_name", "")
        name = f"{given} {family}".strip() or email.split("@")[0]

    jwt_token = await _find_or_create_oauth_user(email, name, "linkedin")
    response = RedirectResponse("/login?oauth=success")
    response.set_cookie(
        key="daleel_oauth_token",
        value=jwt_token,
        httponly=False,
        secure=True,
        samesite="lax",
        max_age=60,
        path="/",
    )
    return response


async def _find_or_create_oauth_user(email: str, name: str, provider: str) -> str:
    user = fetch_one(
        "SELECT id, organization_id, role, email, name FROM users WHERE email = %s",
        (email,)
    )

    if user:
        return create_token(str(user["id"]), user["role"])

    org = execute_returning(
        "INSERT INTO organizations (name) VALUES (%s) RETURNING id, name, industry, created_at",
        (f"{name}'s Organization",)
    )

    random_pw = secrets.token_urlsafe(32)
    pw_hash = hash_password(random_pw)

    user = execute_returning(
        """INSERT INTO users (organization_id, role, email, password_hash, name)
           VALUES (%s, %s, %s, %s, %s)
           RETURNING id, organization_id, role, email, name, created_at""",
        (str(org["id"]), "hiring_manager", email, pw_hash, name)
    )

    return create_token(str(user["id"]), user["role"])
