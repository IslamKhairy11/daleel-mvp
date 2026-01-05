"""
daleel.ai AI Layer
Free and open-source AI matching engine for AEC talent platform.
100% deterministic scoring - NO LLM in scoring path.

Architecture:
- /config: Feature flags and weights configuration
- /embeddings: Text to vectors using sentence-transformers (all-MiniLM-L6-v2)
- /vector_store: FAISS-based local vector storage with rebuild safety
- /matching_engine: Deterministic weighted scoring (40% skills, 30% exp, 20% culture, 10% constraints)
- /explainability: Role-based deterministic explanation templates
- /culture_vectors: Normalized cultural assessment vectors for cosine similarity
- /audit_log: Structured JSON audit logging
- /llm_reasoning: Optional LLM explanations with fallback (NEVER used in scoring)
- /schemas: Typed JSON schemas
"""
from ai_layer.schemas import (
    CareerDigitalTwin,
    JobRequest,
    MatchScore,
    MatchResult,
    MATCH_WEIGHTS,
)
from ai_layer.config import get_flags, get_weights, FeatureFlags
from ai_layer.embeddings import get_embedding, get_embeddings_batch, compute_similarity
from ai_layer.vector_store import VectorStore, TalentVectorStore, JobVectorStore
from ai_layer.matching_engine import MatchingEngine, compute_match_score, rank_candidates, rank_jobs
from ai_layer.llm_reasoning import generate_explanation, ExplanationResult, LLMConfig
from ai_layer.culture_vectors import encode_cultural_profile, compute_cultural_similarity, compute_role_fit
from ai_layer.explainability import generate_explanation_for_match, get_role_template
from ai_layer.audit_log import log_match_event, log_index_event, log_error, log_faiss_rebuild, get_recent_logs, get_match_stats

__version__ = "1.0.0"

__all__ = [
    "CareerDigitalTwin",
    "JobRequest",
    "MatchScore",
    "MatchResult",
    "MATCH_WEIGHTS",
    "get_flags",
    "get_weights",
    "FeatureFlags",
    "get_embedding",
    "get_embeddings_batch",
    "compute_similarity",
    "VectorStore",
    "TalentVectorStore",
    "JobVectorStore",
    "MatchingEngine",
    "compute_match_score",
    "rank_candidates",
    "rank_jobs",
    "generate_explanation",
    "ExplanationResult",
    "LLMConfig",
    "encode_cultural_profile",
    "compute_cultural_similarity",
    "compute_role_fit",
    "generate_explanation_for_match",
    "get_role_template",
    "log_match_event",
    "log_index_event",
    "log_error",
    "log_faiss_rebuild",
    "get_recent_logs",
    "get_match_stats",
]
