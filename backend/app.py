from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes.auth_routes import router as auth_router
from backend.routes.candidate_routes import router as candidate_router
from backend.routes.public_routes import router as public_router

app = FastAPI(
    title="Daleel.ai - Verified Talent Justification Engine",
    version="1.0.0",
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
app.include_router(candidate_router)
app.include_router(public_router)

@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "daleel-engine"}
