"""
FastAPI Application for AI Layer
Exposes matching, embedding, and explanation endpoints
100% deterministic scoring - NO LLM in scoring path
"""
import os
import sys
import time
from typing import List, Optional, Dict, Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ai_layer.schemas import (
    CareerDigitalTwin,
    JobRequest,
    MatchResult,
)
from ai_layer.config import get_flags, get_weights, reload_flags
from ai_layer.audit_log import get_match_stats, get_recent_logs
from ai_layer.embeddings import get_embedding, get_embeddings_batch
from ai_layer.vector_store import TalentVectorStore, JobVectorStore
from ai_layer.matching_engine import MatchingEngine, rank_candidates, rank_jobs
from ai_layer.explainability import generate_explanation_for_match


talent_store: Optional[TalentVectorStore] = None
job_store: Optional[JobVectorStore] = None
matching_engine: Optional[MatchingEngine] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global talent_store, job_store, matching_engine
    print("[AI Layer] Initializing...")
    
    flags = get_flags()
    print(f"[AI Layer] Feature flags: {flags.to_dict()}")
    
    talent_store = TalentVectorStore()
    job_store = JobVectorStore()
    matching_engine = MatchingEngine()
    
    print(f"[AI Layer] Loaded {talent_store.count()} talents, {job_store.count()} jobs")
    print("[AI Layer] Scoring mode: 100% DETERMINISTIC (no LLM)")
    yield
    
    if talent_store:
        talent_store.save()
    if job_store:
        job_store.save()
    print("[AI Layer] Shutdown complete")


app = FastAPI(
    title="daleel.ai AI Layer",
    description="Free and open-source AI matching engine for AEC talent platform. 100% deterministic scoring.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SkillProfileInput(BaseModel):
    technical_skills: List[str] = Field(default_factory=list)
    software_proficiency: List[str] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)


class ExperienceProfileInput(BaseModel):
    years_experience: int = 0
    disciplines: List[str] = Field(default_factory=list)
    project_types: List[str] = Field(default_factory=list)
    seniority_level: str = ""


class CulturalProfileInput(BaseModel):
    work_style: str = ""
    values: List[str] = Field(default_factory=list)
    preferences: List[str] = Field(default_factory=list)
    archetype: str = ""


class TalentInput(BaseModel):
    id: str
    full_name: str
    email: str
    skills: SkillProfileInput = Field(default_factory=SkillProfileInput)
    experience: ExperienceProfileInput = Field(default_factory=ExperienceProfileInput)
    culture: CulturalProfileInput = Field(default_factory=CulturalProfileInput)
    location: str = ""
    salary_expectation_min: Optional[int] = None
    salary_expectation_max: Optional[int] = None


class JobInput(BaseModel):
    id: str
    title: str
    company: str
    required_skills: SkillProfileInput = Field(default_factory=SkillProfileInput)
    required_experience: ExperienceProfileInput = Field(default_factory=ExperienceProfileInput)
    cultural_fit: CulturalProfileInput = Field(default_factory=CulturalProfileInput)
    location: str = ""
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    remote_allowed: bool = False


class MatchRequest(BaseModel):
    talent: TalentInput
    job: JobInput
    include_explanation: bool = False


class RankCandidatesRequest(BaseModel):
    talents: List[TalentInput]
    job: JobInput
    top_k: int = 10
    include_explanations: bool = False


class RankJobsRequest(BaseModel):
    talent: TalentInput
    jobs: List[JobInput]
    top_k: int = 10
    include_explanations: bool = False


class EmbeddingRequest(BaseModel):
    texts: List[str]


class IndexTalentRequest(BaseModel):
    talents: List[TalentInput]


class IndexJobRequest(BaseModel):
    jobs: List[JobInput]


class SearchRequest(BaseModel):
    query_text: str
    k: int = 10
    search_type: str = "talents"


def _input_to_talent(input: TalentInput) -> CareerDigitalTwin:
    return CareerDigitalTwin.from_dict({
        "id": input.id,
        "full_name": input.full_name,
        "email": input.email,
        "skills": input.skills.model_dump(),
        "experience": input.experience.model_dump(),
        "culture": input.culture.model_dump(),
        "location": input.location,
        "salary_expectation_min": input.salary_expectation_min,
        "salary_expectation_max": input.salary_expectation_max,
    })


def _input_to_job(input: JobInput) -> JobRequest:
    return JobRequest.from_dict({
        "id": input.id,
        "title": input.title,
        "company": input.company,
        "required_skills": input.required_skills.model_dump(),
        "required_experience": input.required_experience.model_dump(),
        "cultural_fit": input.cultural_fit.model_dump(),
        "location": input.location,
        "salary_min": input.salary_min,
        "salary_max": input.salary_max,
        "remote_allowed": input.remote_allowed,
    })


def _get_matched_skills(talent_input: TalentInput, job_input: JobInput) -> List[str]:
    talent_skills = set(s.lower() for s in talent_input.skills.technical_skills)
    job_skills = set(s.lower() for s in job_input.required_skills.technical_skills)
    return list(talent_skills & job_skills)


def _get_matched_experience(talent_input: TalentInput, job_input: JobInput) -> List[str]:
    talent_exp = set(d.lower() for d in talent_input.experience.disciplines)
    job_exp = set(d.lower() for d in job_input.required_experience.disciplines)
    return list(talent_exp & job_exp)


@app.get("/health")
async def health_check():
    flags = get_flags()
    return {
        "status": "healthy",
        "scoring_mode": "deterministic",
        "talents_indexed": talent_store.count() if talent_store else 0,
        "jobs_indexed": job_store.count() if job_store else 0,
        "feature_flags": flags.to_dict(),
    }


@app.get("/config")
async def get_config():
    flags = get_flags()
    return {
        "weights": get_weights(),
        "embedding_model": "all-MiniLM-L6-v2",
        "embedding_dim": 384,
        "scoring_mode": "deterministic",
        "llm_explanations_enabled": flags.llm_explanations_enabled,
        "feature_flags": flags.to_dict(),
    }


@app.post("/config/reload")
async def reload_config():
    flags = reload_flags()
    return {"status": "reloaded", "flags": flags.to_dict()}


@app.get("/stats")
async def get_stats():
    return {
        "match_stats_24h": get_match_stats(24),
        "talent_count": talent_store.count() if talent_store else 0,
        "job_count": job_store.count() if job_store else 0,
    }


@app.get("/audit/recent")
async def get_recent_audit_logs(limit: int = 50):
    return {"logs": get_recent_logs(limit)}


@app.post("/match")
async def compute_match(request: MatchRequest):
    """Compute match between a single talent and job. 100% deterministic."""
    try:
        talent = _input_to_talent(request.talent)
        job = _input_to_job(request.job)
        
        result = matching_engine.match(talent, job)
        response = result.to_dict()
        
        if request.include_explanation:
            explanation = generate_explanation_for_match(
                talent_id=talent.id,
                talent_name=talent.full_name,
                job_id=job.id,
                job_title=job.title,
                company_name=job.company,
                scores=result.score.to_dict(),
                matched_skills=_get_matched_skills(request.talent, request.job),
                matched_experience=_get_matched_experience(request.talent, request.job),
            )
            response["explanation_data"] = explanation
        
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/rank/candidates")
async def rank_candidates_endpoint(request: RankCandidatesRequest):
    """Rank multiple candidates for a single job. 100% deterministic."""
    try:
        talents = [_input_to_talent(t) for t in request.talents]
        job = _input_to_job(request.job)
        
        results = rank_candidates(talents, job, top_k=request.top_k)
        
        response = []
        for i, result in enumerate(results):
            item = result.to_dict()
            if request.include_explanations:
                talent_input = request.talents[i] if i < len(request.talents) else None
                if talent_input:
                    explanation = generate_explanation_for_match(
                        talent_id=result.talent_id,
                        talent_name=talent_input.full_name,
                        job_id=job.id,
                        job_title=job.title,
                        company_name=job.company,
                        scores=result.score.to_dict(),
                        matched_skills=_get_matched_skills(talent_input, request.job),
                        matched_experience=_get_matched_experience(talent_input, request.job),
                    )
                    item["explanation_data"] = explanation
            response.append(item)
        
        return {"matches": response, "total": len(response)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/rank/jobs")
async def rank_jobs_endpoint(request: RankJobsRequest):
    """Rank multiple jobs for a single talent. 100% deterministic."""
    try:
        talent = _input_to_talent(request.talent)
        jobs = [_input_to_job(j) for j in request.jobs]
        
        results = rank_jobs(talent, jobs, top_k=request.top_k)
        
        response = []
        for i, result in enumerate(results):
            item = result.to_dict()
            if request.include_explanations:
                job_input = request.jobs[i] if i < len(request.jobs) else None
                if job_input:
                    explanation = generate_explanation_for_match(
                        talent_id=talent.id,
                        talent_name=talent.full_name,
                        job_id=result.job_id,
                        job_title=job_input.title,
                        company_name=job_input.company,
                        scores=result.score.to_dict(),
                        matched_skills=_get_matched_skills(request.talent, job_input),
                        matched_experience=_get_matched_experience(request.talent, job_input),
                    )
                    item["explanation_data"] = explanation
            response.append(item)
        
        return {"matches": response, "total": len(response)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/embeddings")
async def generate_embeddings(request: EmbeddingRequest):
    """Generate embeddings for texts."""
    try:
        embeddings = get_embeddings_batch(request.texts)
        return {
            "embeddings": embeddings.tolist(),
            "dimension": embeddings.shape[1] if embeddings.ndim > 1 else 384,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/index/talents")
async def index_talents(request: IndexTalentRequest):
    """Index talents for vector search."""
    try:
        indexed = 0
        for talent_input in request.talents:
            talent = _input_to_talent(talent_input)
            
            combined_text = f"{talent.skills.to_text()} {talent.experience.to_text()} {talent.culture.to_text()}"
            embedding = get_embedding(combined_text)
            
            talent_store.add(
                id=talent.id,
                embedding=embedding,
                metadata={
                    "full_name": talent.full_name,
                    "email": talent.email,
                    "location": talent.location,
                },
            )
            indexed += 1
        
        talent_store.save()
        return {"indexed": indexed, "total": talent_store.count()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/index/jobs")
async def index_jobs(request: IndexJobRequest):
    """Index jobs for vector search."""
    try:
        indexed = 0
        for job_input in request.jobs:
            job = _input_to_job(job_input)
            
            combined_text = f"{job.required_skills.to_text()} {job.required_experience.to_text()} {job.cultural_fit.to_text()}"
            embedding = get_embedding(combined_text)
            
            job_store.add(
                id=job.id,
                embedding=embedding,
                metadata={
                    "title": job.title,
                    "company": job.company,
                    "location": job.location,
                },
            )
            indexed += 1
        
        job_store.save()
        return {"indexed": indexed, "total": job_store.count()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/search")
async def vector_search(request: SearchRequest):
    """Search for similar talents or jobs."""
    try:
        query_embedding = get_embedding(request.query_text)
        
        if request.search_type == "talents":
            results = talent_store.search(query_embedding, k=request.k)
        else:
            results = job_store.search(query_embedding, k=request.k)
        
        return {
            "results": [
                {"id": id, "similarity": score, "metadata": meta}
                for id, score, meta in results
            ],
            "total": len(results),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("AI_LAYER_PORT", "8001"))
    uvicorn.run(app, host="0.0.0.0", port=port)
