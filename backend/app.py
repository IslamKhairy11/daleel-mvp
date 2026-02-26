from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes.auth_routes import router as auth_router
from backend.routes.oauth_routes import router as oauth_router
from backend.routes.candidate_routes import router as candidate_router
from backend.routes.public_routes import router as public_router
from backend.routes.job_routes import router as job_router
from backend.routes.assessment_routes import router as assessment_router
from backend.routes.team_routes import router as team_router
from backend.routes.campaign_routes import router as campaign_router
from backend.routes.admin_routes import router as admin_router
from backend.routes.v4_assessment_routes import router as v4_assessment_router

app = FastAPI(
    title="Daleel.ai - Verified Talent Justification Engine",
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(oauth_router)
app.include_router(candidate_router)
app.include_router(public_router)
app.include_router(job_router)
app.include_router(assessment_router)
app.include_router(team_router)
app.include_router(campaign_router)
app.include_router(admin_router)
app.include_router(v4_assessment_router)

@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "daleel-engine", "version": "2.0"}
