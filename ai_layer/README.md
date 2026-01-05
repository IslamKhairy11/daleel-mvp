# daleel.ai AI Layer

Free and open-source AI matching engine for AEC talent platform.

## Architecture

```
ai_layer/
├── schemas/           # Typed JSON schemas
│   └── types.py       # CareerDigitalTwin, JobRequest, MatchResult
├── embeddings/        # Text → Vectors
│   └── embedder.py    # sentence-transformers (all-MiniLM-L6-v2)
├── vector_store/      # Local vector storage
│   └── store.py       # FAISS with persistence
├── matching_engine/   # Deterministic matching
│   └── matcher.py     # Weighted scoring (no LLM)
├── llm_reasoning/     # Optional explanations
│   └── explainer.py   # Ollama/HuggingFace with fallback
└── api.py             # FastAPI endpoints
```

## Key Principles

1. **No Paid APIs**: Uses only free/open-source tools
2. **CPU-First**: Runs on Replit without GPU
3. **Deterministic Matching**: No LLM in scoring logic
4. **LLM Optional**: Graceful fallback if unavailable
5. **Local Persistence**: FAISS indices saved to disk

## Matching Formula

| Component | Weight |
|-----------|--------|
| Skills | 40% |
| Experience | 30% |
| Cultural Fit | 20% |
| Constraints | 10% |

## Installation

```bash
pip install -r ai_layer/requirements.txt
```

## Running

```bash
# Start API server
python -m ai_layer.api

# Or with uvicorn
uvicorn ai_layer.api:app --host 0.0.0.0 --port 8001
```

## API Endpoints

### Health & Config
- `GET /health` - Service health check
- `GET /config` - Current configuration

### Matching
- `POST /match` - Match single talent to job
- `POST /rank/candidates` - Rank talents for a job
- `POST /rank/jobs` - Rank jobs for a talent

### Vector Operations
- `POST /embeddings` - Generate embeddings
- `POST /index/talents` - Index talents for search
- `POST /index/jobs` - Index jobs for search
- `POST /search` - Vector similarity search

## Switching Models

### Embedding Model

Edit `embeddings/embedder.py`:

```python
class EmbeddingModel:
    MODEL_NAME = "all-MiniLM-L6-v2"  # Change here
    EMBEDDING_DIM = 384              # Update dimension
```

Alternatives:
- `paraphrase-MiniLM-L6-v2` (faster, smaller)
- `all-mpnet-base-v2` (more accurate, larger)

### LLM Backend

Set environment variables:

```bash
# For Ollama (local)
export LLM_BACKEND=ollama
export OLLAMA_URL=http://localhost:11434
export OLLAMA_MODEL=mistral:7b

# For HuggingFace (free tier)
export LLM_BACKEND=huggingface
export HF_API_TOKEN=your_token
export HF_MODEL=mistralai/Mistral-7B-Instruct-v0.1
```

## Example Usage

### Match Request

```json
POST /match
{
  "talent": {
    "id": "t1",
    "full_name": "Ahmed Hassan",
    "email": "ahmed@example.com",
    "skills": {
      "technical_skills": ["Revit", "AutoCAD", "BIM"],
      "software_proficiency": ["Revit 2024", "Navisworks"],
      "certifications": ["Autodesk Certified Professional"]
    },
    "experience": {
      "years_experience": 8,
      "disciplines": ["Architecture", "MEP"],
      "project_types": ["Commercial", "Healthcare"],
      "seniority_level": "Senior"
    }
  },
  "job": {
    "id": "j1",
    "title": "Senior BIM Manager",
    "company": "ABC Architecture",
    "required_skills": {
      "technical_skills": ["BIM", "Revit", "Coordination"],
      "software_proficiency": ["Revit", "Navisworks", "BIM 360"]
    },
    "required_experience": {
      "years_experience": 5,
      "disciplines": ["Architecture"],
      "seniority_level": "Senior"
    }
  },
  "include_explanation": true
}
```

### Response

```json
{
  "talent_id": "t1",
  "job_id": "j1",
  "score": {
    "skills_score": 0.85,
    "experience_score": 0.78,
    "culture_score": 0.65,
    "constraints_score": 0.80,
    "total_score": 0.79
  },
  "match_reasons": [
    "Matching technical skills: revit, bim",
    "Matching software: revit, navisworks",
    "Meets experience requirement (8 years)"
  ],
  "explanation_data": {
    "success": true,
    "explanation": "This candidate shows strong alignment (79% match) with the Senior BIM Manager position...",
    "top_strengths": ["Strong technical skill alignment", "Relevant industry experience"],
    "potential_gaps": [],
    "fallback_used": true
  }
}
```

## Development

### Testing Embeddings

```python
from ai_layer.embeddings import get_embedding, compute_similarity

emb1 = get_embedding("Revit BIM Architecture")
emb2 = get_embedding("AutoCAD structural design")
similarity = compute_similarity(emb1, emb2)
print(f"Similarity: {similarity:.4f}")
```

### Testing Matching

```python
from ai_layer.schemas import CareerDigitalTwin, JobRequest
from ai_layer.matching_engine import compute_match_score

talent = CareerDigitalTwin.from_dict({...})
job = JobRequest.from_dict({...})
result = compute_match_score(talent, job)
print(result.to_dict())
```
