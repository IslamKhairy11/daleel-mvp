from fastapi import APIRouter, HTTPException, Depends
from backend.models import UserCreate, UserLogin, TokenResponse
from backend.services.auth_service import register_user, login_user
from backend.deps import get_current_user_dep

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=TokenResponse)
async def register(data: UserCreate):
    try:
        return await register_user(data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin):
    try:
        return await login_user(data)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))

@router.get("/me")
async def get_me(user=Depends(get_current_user_dep)):
    return {
        "id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "organization_id": str(user.organization_id) if user.organization_id else None
    }
