import os
import secrets
import hashlib
import hmac
import time
import json
import base64
import httpx
import urllib.parse
import traceback
from fastapi import APIRouter, HTTPException, Response, Request
from fastapi.responses import RedirectResponse
from backend.database import fetch_one, execute_returning
from backend.services.auth_service import create_token, hash_password, is_business_email

router = APIRouter(prefix="/api/auth", tags=["oauth"])

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_OAUTH_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.environ.get("GOOGLE_OAUTH_CLIENT_SECRET", "")
LINKEDIN_CLIENT_ID = os.environ.get("LINKEDIN_CLIENT_ID", "")
LINKEDIN_CLIENT_SECRET = os.environ.get("LINKEDIN_CLIENT_SECRET", "")

_STATE_SECRET = os.environ.get("GOOGLE_OAUTH_CLIENT_SECRET", "daleel-oauth-state-secret")


def _get_base_url(request: Request = None):
    is_deployment = os.environ.get("REPLIT_DEPLOYMENT") == "1"
    if is_deployment:
        domain = os.environ.get("REPLIT_DOMAINS", "").split(",")[0].strip()
        if domain:
            return f"https://{domain}"

    if request:
        forwarded_host = request.headers.get("x-forwarded-host", "")
        host = request.headers.get("host", "")
        actual_host = forwarded_host or host
        if actual_host and "localhost" not in actual_host and "127.0.0.1" not in actual_host:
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
    payload = json.dumps({"p": provider, "t": int(time.time()), "n": secrets.token_hex(8)})
    encoded = base64.urlsafe_b64encode(payload.encode()).decode().rstrip("=")
    sig = hmac.new(_STATE_SECRET.encode(), encoded.encode(), hashlib.sha256).hexdigest()[:16]
    return f"{encoded}.{sig}"


def _validate_state(state: str, expected_provider: str) -> bool:
    try:
        parts = state.rsplit(".", 1)
        if len(parts) != 2:
            return False
        encoded, sig = parts
        expected_sig = hmac.new(_STATE_SECRET.encode(), encoded.encode(), hashlib.sha256).hexdigest()[:16]
        if not hmac.compare_digest(sig, expected_sig):
            return False
        padding = 4 - len(encoded) % 4
        if padding != 4:
            encoded += "=" * padding
        payload = json.loads(base64.urlsafe_b64decode(encoded))
        if payload.get("p") != expected_provider:
            return False
        created = payload.get("t", 0)
        if time.time() - created > 600:
            return False
        return True
    except Exception:
        return False


@router.get("/google")
async def google_login(request: Request):
    base_url = _get_base_url(request)
    redirect_uri = f"{base_url}/api/auth/google/callback"
    state = _generate_state("google")
    print(f"[OAuth] Google login: redirect_uri={redirect_uri}")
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
    print(f"[OAuth] Google callback: error={error}, has_code={bool(code)}, has_state={bool(state)}")

    if error or not code:
        print(f"[OAuth] Google auth failed: error={error}")
        return RedirectResponse("/login?error=google_auth_failed")

    if not state or not _validate_state(state, "google"):
        print(f"[OAuth] Invalid state token")
        return RedirectResponse("/login?error=invalid_state")

    base_url = _get_base_url(request)
    redirect_uri = f"{base_url}/api/auth/google/callback"
    print(f"[OAuth] Google token exchange: redirect_uri={redirect_uri}")

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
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
            print(f"[OAuth] Google token failed: {token_res.status_code} {token_res.text[:200]}")
            return RedirectResponse("/login?error=google_token_failed")

        tokens = token_res.json()
        access_token = tokens.get("access_token")

        async with httpx.AsyncClient(timeout=10.0) as client:
            user_res = await client.get(
                "https://www.googleapis.com/oauth2/v2/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )

        if user_res.status_code != 200:
            print(f"[OAuth] Google userinfo failed: {user_res.status_code}")
            return RedirectResponse("/login?error=google_userinfo_failed")

        user_info = user_res.json()
        email = user_info.get("email", "")
        name = user_info.get("name", "")

        if not email:
            return RedirectResponse("/login?error=no_email")

        if not name:
            name = email.split("@")[0]

        print(f"[OAuth] Google login success: {email}")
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
    except ValueError as ve:
        if "personal_email" in str(ve):
            return RedirectResponse("/login?error=personal_email")
        print(f"[OAuth] Google error: {traceback.format_exc()}")
        return RedirectResponse("/login?error=google_exception")
    except Exception as e:
        print(f"[OAuth] Google error: {traceback.format_exc()}")
        return RedirectResponse("/login?error=google_exception")


@router.get("/linkedin")
async def linkedin_login(request: Request):
    base_url = _get_base_url(request)
    redirect_uri = f"{base_url}/api/auth/linkedin/callback"
    state = _generate_state("linkedin")
    print(f"[OAuth] LinkedIn login: redirect_uri={redirect_uri}")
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
    print(f"[OAuth] LinkedIn callback: error={error}, has_code={bool(code)}, has_state={bool(state)}")

    if error or not code:
        print(f"[OAuth] LinkedIn auth failed: error={error}")
        return RedirectResponse("/login?error=linkedin_auth_failed")

    if not state or not _validate_state(state, "linkedin"):
        print(f"[OAuth] Invalid state token")
        return RedirectResponse("/login?error=invalid_state")

    base_url = _get_base_url(request)
    redirect_uri = f"{base_url}/api/auth/linkedin/callback"
    print(f"[OAuth] LinkedIn token exchange: redirect_uri={redirect_uri}")

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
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
            print(f"[OAuth] LinkedIn token failed: {token_res.status_code} {token_res.text[:200]}")
            return RedirectResponse("/login?error=linkedin_token_failed")

        tokens = token_res.json()
        access_token = tokens.get("access_token")

        async with httpx.AsyncClient(timeout=10.0) as client:
            user_res = await client.get(
                "https://api.linkedin.com/v2/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )

        if user_res.status_code != 200:
            print(f"[OAuth] LinkedIn userinfo failed: {user_res.status_code}")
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

        print(f"[OAuth] LinkedIn login success: {email}")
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
    except ValueError as ve:
        if "personal_email" in str(ve):
            return RedirectResponse("/login?error=personal_email")
        print(f"[OAuth] LinkedIn error: {traceback.format_exc()}")
        return RedirectResponse("/login?error=linkedin_exception")
    except Exception as e:
        print(f"[OAuth] LinkedIn error: {traceback.format_exc()}")
        return RedirectResponse("/login?error=linkedin_exception")


async def _find_or_create_oauth_user(email: str, name: str, provider: str) -> str:
    user = fetch_one(
        "SELECT id, organization_id, role, email, name FROM users WHERE email = %s",
        (email,)
    )

    if user:
        return create_token(str(user["id"]), user["role"])

    if not is_business_email(email):
        raise ValueError("personal_email")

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
