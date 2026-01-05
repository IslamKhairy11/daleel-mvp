"""
LLM Reasoning Module
Optional layer for generating human-readable explanations
Must gracefully fail if LLM is unavailable
Supports: Ollama (local), Hugging Face Inference API (free tier)
"""
import os
import json
import requests
from dataclasses import dataclass, field
from typing import Optional, List, Dict, Any

import sys
sys.path.insert(0, str(__file__).rsplit("/", 2)[0])

from ai_layer.schemas import (
    CareerDigitalTwin,
    JobRequest,
    MatchResult,
    LLM_EXPLANATION_PROMPT,
)


@dataclass
class LLMConfig:
    """Configuration for LLM backend."""
    
    backend: str = "ollama"
    ollama_url: str = "http://localhost:11434"
    ollama_model: str = "mistral:7b"
    hf_api_url: str = "https://api-inference.huggingface.co/models"
    hf_model: str = "mistralai/Mistral-7B-Instruct-v0.1"
    hf_token: Optional[str] = None
    timeout: int = 30
    max_tokens: int = 500
    temperature: float = 0.1
    
    @classmethod
    def from_env(cls) -> "LLMConfig":
        """Create config from environment variables."""
        return cls(
            backend=os.getenv("LLM_BACKEND", "ollama"),
            ollama_url=os.getenv("OLLAMA_URL", "http://localhost:11434"),
            ollama_model=os.getenv("OLLAMA_MODEL", "mistral:7b"),
            hf_token=os.getenv("HF_API_TOKEN"),
            hf_model=os.getenv("HF_MODEL", "mistralai/Mistral-7B-Instruct-v0.1"),
        )


@dataclass
class ExplanationResult:
    """Result from LLM explanation generation."""
    
    success: bool
    explanation: str = ""
    top_strengths: List[str] = field(default_factory=list)
    potential_gaps: List[str] = field(default_factory=list)
    error: Optional[str] = None
    fallback_used: bool = False
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "success": self.success,
            "explanation": self.explanation,
            "top_strengths": self.top_strengths,
            "potential_gaps": self.potential_gaps,
            "error": self.error,
            "fallback_used": self.fallback_used,
        }


def _call_ollama(prompt: str, config: LLMConfig) -> Optional[str]:
    """Call Ollama API for local LLM inference."""
    try:
        response = requests.post(
            f"{config.ollama_url}/api/generate",
            json={
                "model": config.ollama_model,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": config.temperature,
                    "num_predict": config.max_tokens,
                },
            },
            timeout=config.timeout,
        )
        
        if response.status_code == 200:
            return response.json().get("response", "")
        else:
            print(f"[LLM] Ollama error: {response.status_code}")
            return None
            
    except requests.exceptions.ConnectionError:
        print("[LLM] Ollama not available (connection refused)")
        return None
    except Exception as e:
        print(f"[LLM] Ollama error: {e}")
        return None


def _call_huggingface(prompt: str, config: LLMConfig) -> Optional[str]:
    """Call Hugging Face Inference API (free tier)."""
    if not config.hf_token:
        print("[LLM] HuggingFace token not configured")
        return None
    
    try:
        headers = {"Authorization": f"Bearer {config.hf_token}"}
        payload = {
            "inputs": prompt,
            "parameters": {
                "max_new_tokens": config.max_tokens,
                "temperature": config.temperature,
                "return_full_text": False,
            },
        }
        
        response = requests.post(
            f"{config.hf_api_url}/{config.hf_model}",
            headers=headers,
            json=payload,
            timeout=config.timeout,
        )
        
        if response.status_code == 200:
            result = response.json()
            if isinstance(result, list) and len(result) > 0:
                return result[0].get("generated_text", "")
            return None
        else:
            print(f"[LLM] HuggingFace error: {response.status_code}")
            return None
            
    except Exception as e:
        print(f"[LLM] HuggingFace error: {e}")
        return None


def _parse_llm_response(response: str) -> Optional[Dict[str, Any]]:
    """Parse JSON from LLM response."""
    try:
        start = response.find("{")
        end = response.rfind("}") + 1
        if start >= 0 and end > start:
            json_str = response[start:end]
            return json.loads(json_str)
    except json.JSONDecodeError:
        pass
    return None


def _generate_fallback_explanation(
    talent: CareerDigitalTwin,
    job: JobRequest,
    match: MatchResult,
) -> ExplanationResult:
    """
    Generate a deterministic fallback explanation without LLM.
    Uses match reasons and scores to construct explanation.
    """
    score_pct = int(match.score.total_score * 100)
    
    strengths = []
    if match.score.skills_score > 0.7:
        strengths.append("Strong technical skill alignment")
    if match.score.experience_score > 0.7:
        strengths.append("Relevant industry experience")
    if match.score.culture_score > 0.7:
        strengths.append("Good cultural fit indicators")
    
    if not strengths and match.match_reasons:
        strengths = match.match_reasons[:3]
    
    gaps = []
    if match.score.skills_score < 0.5:
        gaps.append("Some required skills may need development")
    if match.score.experience_score < 0.5:
        gaps.append("Experience level differs from requirements")
    if match.score.constraints_score < 0.5:
        gaps.append("Location or salary constraints may need discussion")
    
    if score_pct >= 80:
        fit_desc = "excellent"
    elif score_pct >= 65:
        fit_desc = "strong"
    elif score_pct >= 50:
        fit_desc = "moderate"
    else:
        fit_desc = "potential"
    
    explanation = (
        f"This candidate shows {fit_desc} alignment ({score_pct}% match) "
        f"with the {job.title} position at {job.company}. "
    )
    
    if strengths:
        explanation += f"Key strengths include: {', '.join(strengths[:2]).lower()}. "
    
    if gaps:
        explanation += f"Areas for consideration: {gaps[0].lower()}."
    
    return ExplanationResult(
        success=True,
        explanation=explanation.strip(),
        top_strengths=strengths[:3] if strengths else ["Profile under review"],
        potential_gaps=gaps[:2] if gaps else [],
        fallback_used=True,
    )


def generate_explanation(
    talent: CareerDigitalTwin,
    job: JobRequest,
    match: MatchResult,
    config: Optional[LLMConfig] = None,
) -> ExplanationResult:
    """
    Generate a human-readable explanation for a match.
    Falls back to deterministic explanation if LLM unavailable.
    
    Args:
        talent: The candidate profile
        job: The job posting
        match: The computed match result
        config: Optional LLM configuration
        
    Returns:
        ExplanationResult with explanation and analysis
    """
    if config is None:
        config = LLMConfig.from_env()
    
    prompt = LLM_EXPLANATION_PROMPT.format(
        candidate_profile=f"{talent.full_name}: {talent.skills.to_text()} {talent.experience.to_text()}",
        job_requirements=f"{job.title} at {job.company}: {job.required_skills.to_text()} {job.required_experience.to_text()}",
        skills_score=int(match.score.skills_score * 100),
        experience_score=int(match.score.experience_score * 100),
        culture_score=int(match.score.culture_score * 100),
        constraints_score=int(match.score.constraints_score * 100),
        total_score=int(match.score.total_score * 100),
    )
    
    response = None
    
    if config.backend == "ollama":
        response = _call_ollama(prompt, config)
    elif config.backend == "huggingface":
        response = _call_huggingface(prompt, config)
    
    if response:
        parsed = _parse_llm_response(response)
        if parsed:
            return ExplanationResult(
                success=True,
                explanation=parsed.get("explanation", ""),
                top_strengths=parsed.get("top_strengths", []),
                potential_gaps=parsed.get("potential_gaps", []),
                fallback_used=False,
            )
    
    return _generate_fallback_explanation(talent, job, match)
