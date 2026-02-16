from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
import bcrypt as _bcrypt
from backend.config import JWT_SECRET, JWT_ALGORITHM, JWT_EXPIRATION_HOURS
from backend.database import fetch_one, execute_returning
from backend.models import UserCreate, UserLogin, UserResponse, TokenResponse
import uuid


def hash_password(password: str) -> str:
    return _bcrypt.hashpw(password.encode("utf-8")[:72], _bcrypt.gensalt()).decode("utf-8")

def verify_password(password: str, hashed: str) -> bool:
    return _bcrypt.checkpw(password.encode("utf-8")[:72], hashed.encode("utf-8"))

def create_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except JWTError:
        return None


BLOCKED_EMAIL_DOMAINS = [
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "yahoo.fr", "yahoo.de",
    "outlook.com", "hotmail.com", "hotmail.co.uk", "live.com", "msn.com",
    "aol.com", "icloud.com", "me.com", "mac.com",
    "protonmail.com", "proton.me", "tutanota.com", "zoho.com",
    "mail.com", "yandex.com", "yandex.ru", "gmx.com", "gmx.de",
    "fastmail.com", "hushmail.com", "inbox.com",
    "qq.com", "163.com", "126.com", "sina.com",
    "rediffmail.com", "web.de", "t-online.de",
]


def is_business_email(email: str) -> bool:
    domain = email.lower().strip().split("@")[-1]
    return domain not in BLOCKED_EMAIL_DOMAINS


async def register_user(data: UserCreate) -> TokenResponse:
    if not is_business_email(data.email):
        raise ValueError("Please use your company email address. Personal email providers (Gmail, Outlook, Yahoo, etc.) are not allowed for employer accounts.")

    existing = fetch_one("SELECT id FROM users WHERE email = %s", (data.email,))
    if existing:
        raise ValueError("Email already registered")

    org_id = None
    if data.organization_name:
        org = execute_returning(
            "INSERT INTO organizations (name) VALUES (%s) RETURNING id, name, industry, created_at",
            (data.organization_name,)
        )
        org_id = org["id"]

    pw_hash = hash_password(data.password)
    user = execute_returning(
        """INSERT INTO users (organization_id, role, email, password_hash, name)
           VALUES (%s, %s, %s, %s, %s)
           RETURNING id, organization_id, role, email, name, created_at""",
        (str(org_id) if org_id else None, data.role, data.email, pw_hash, data.name)
    )

    token = create_token(str(user["id"]), user["role"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"], email=user["email"], name=user["name"],
            role=user["role"], organization_id=user["organization_id"]
        )
    )


async def login_user(data: UserLogin) -> TokenResponse:
    user = fetch_one(
        "SELECT id, organization_id, role, email, name, password_hash FROM users WHERE email = %s",
        (data.email,)
    )
    if not user or not verify_password(data.password, user["password_hash"]):
        raise ValueError("Invalid email or password")

    token = create_token(str(user["id"]), user["role"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"], email=user["email"], name=user["name"],
            role=user["role"], organization_id=user["organization_id"]
        )
    )


def get_current_user(token: str) -> UserResponse | None:
    payload = decode_token(token)
    if not payload:
        return None
    user = fetch_one(
        "SELECT id, organization_id, role, email, name FROM users WHERE id = %s",
        (payload["sub"],)
    )
    if not user:
        return None
    return UserResponse(**user)
