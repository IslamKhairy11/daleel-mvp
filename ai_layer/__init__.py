"""
daleel.ai AI Layer
Free and open-source AI matching engine for AEC talent platform.

Architecture:
- /embeddings: Text to vectors using sentence-transformers
- /vector_store: FAISS-based local vector storage
- /matching_engine: Deterministic weighted scoring
- /llm_reasoning: Optional LLM explanations with fallback
- /schemas: Typed JSON schemas
"""
from ai_layer.schemas import (
    CareerDigitalTwin,
    JobRequest,
    MatchScore,
    MatchResult,
    MATCH_WEIGHTS,
)
from ai_layer.embeddings import get_embedding, get_embeddings_batch, compute_similarity
from ai_layer.vector_store import VectorStore, TalentVectorStore, JobVectorStore
from ai_layer.matching_engine import MatchingEngine, compute_match_score, rank_candidates, rank_jobs
from ai_layer.llm_reasoning import generate_explanation, ExplanationResult, LLMConfig

__version__ = "0.1.0"

__all__ = [
    "CareerDigitalTwin",
    "JobRequest",
    "MatchScore",
    "MatchResult",
    "MATCH_WEIGHTS",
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
]
