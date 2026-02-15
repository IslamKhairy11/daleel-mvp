from fastapi import Header, HTTPException
from backend.services.auth_service import get_current_user
from backend.models import UserResponse


async def get_current_user_dep(authorization: str = Header(None)) -> UserResponse:
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header required")

    token = authorization.replace("Bearer ", "") if authorization.startswith("Bearer ") else authorization
    user = get_current_user(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user
