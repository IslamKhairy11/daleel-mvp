from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Any
from uuid import UUID
from datetime import datetime


class OrgCreate(BaseModel):
    name: str
    industry: Optional[str] = None

class OrgResponse(BaseModel):
    id: UUID
    name: str
    industry: Optional[str]
    created_at: Optional[datetime]


class UserCreate(BaseModel):
    email: str
    password: str
    name: str
    role: str = "hiring_manager"
    organization_name: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: UUID
    email: str
    name: Optional[str]
    role: str
    organization_id: Optional[UUID]


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class CandidateCreate(BaseModel):
    name: str
    email: str
    organization_id: Optional[UUID] = None

class CandidateResponse(BaseModel):
    id: UUID
    name: str
    email: str
    organization_id: Optional[UUID]
    parsed_status: Optional[str]
    created_at: Optional[datetime]
    profile: Optional[dict] = None
    scores: Optional[dict] = None


class CandidateProfileResponse(BaseModel):
    candidate_id: UUID
    education_json: Optional[Any] = None
    experience_json: Optional[Any] = None
    skills_json: Optional[Any] = None
    tools_json: Optional[Any] = None
    years_experience: Optional[float] = None
    last_employer: Optional[str] = None
    last_position: Optional[str] = None


class PotentialScoreResponse(BaseModel):
    candidate_id: UUID
    technical_score: Optional[float]
    cognitive_score: Optional[float]
    behavioral_alignment: Optional[float]
    experience_depth: Optional[float]
    final_potential_score: Optional[float]
    justification_json: Optional[dict] = None


class Layer2Response(BaseModel):
    session_id: UUID
    theta_score: float
    completed: bool
    questions_answered: int


class JustificationReport(BaseModel):
    candidate_id: UUID
    candidate_name: str
    overall_score: float
    technical_readiness: float
    cognitive_ability: float
    behavioral_fit: float
    experience_depth: float
    evidence_summary: list[dict]
    recommendation: str
    confidence_level: str
    risk_factors: list[str]
    growth_indicators: list[str]
