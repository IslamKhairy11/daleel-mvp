"""
Matching Engine Module
Pure Python deterministic matching logic
Weighted scoring: Skills 40%, Experience 30%, Culture 20%, Constraints 10%
NO LLM inside scoring logic - 100% deterministic
"""
import time
import numpy as np
from typing import List, Dict, Any, Optional, Tuple

import sys
sys.path.insert(0, str(__file__).rsplit("/", 2)[0])

from ai_layer.schemas import (
    CareerDigitalTwin,
    JobRequest,
    MatchScore,
    MatchResult,
    MATCH_WEIGHTS,
)
from ai_layer.config import get_flags, get_weights
from ai_layer.audit_log import log_match_event
from ai_layer.culture_vectors import compute_cultural_similarity


def _safe_get_embedding(text: str) -> np.ndarray:
    """Safely get embedding, return zeros if disabled or error."""
    flags = get_flags()
    if not flags.embeddings_enabled:
        return np.zeros(384)
    
    try:
        from ai_layer.embeddings import get_embedding
        return get_embedding(text)
    except Exception as e:
        print(f"[MatchingEngine] Embedding error: {e}")
        return np.zeros(384)


def _compute_text_similarity(text1: str, text2: str) -> float:
    """Compute cosine similarity between two texts using embeddings."""
    if not text1 or not text2:
        return 0.0
    
    try:
        from ai_layer.embeddings import compute_similarity
        emb1 = _safe_get_embedding(text1)
        emb2 = _safe_get_embedding(text2)
        similarity = compute_similarity(emb1, emb2)
        return (similarity + 1) / 2
    except:
        return 0.0


class MatchingEngine:
    """
    Deterministic matching engine for talent-to-job matching.
    Uses embedding-based similarity with weighted scoring.
    100% deterministic - NO LLM in scoring path.
    """
    
    def __init__(self, weights: Optional[Dict[str, float]] = None):
        self.weights = weights or get_weights()
        self._validate_weights()
        self.flags = get_flags()
    
    def _validate_weights(self):
        total = sum(self.weights.values())
        if abs(total - 1.0) > 0.01:
            raise ValueError(f"Weights must sum to 1.0, got {total}")
    
    def compute_skills_similarity(
        self,
        talent: CareerDigitalTwin,
        job: JobRequest,
    ) -> Tuple[float, List[str]]:
        """
        Compute skills similarity score.
        Returns score (0-1) and list of matching reasons.
        """
        talent_text = talent.skills.to_text()
        job_text = job.required_skills.to_text()
        
        if not talent_text or not job_text:
            return 0.0, []
        
        embedding_score = _compute_text_similarity(talent_text, job_text)
        
        reasons = []
        exact_match_score = 0.0
        
        talent_skills_set = set(s.lower() for s in talent.skills.technical_skills)
        job_skills_set = set(s.lower() for s in job.required_skills.technical_skills)
        matching_skills = talent_skills_set & job_skills_set
        if matching_skills:
            reasons.append(f"Matching technical skills: {', '.join(list(matching_skills)[:3])}")
            exact_match_score += len(matching_skills) / max(len(job_skills_set), 1) * 0.4
        
        talent_software = set(s.lower() for s in talent.skills.software_proficiency)
        job_software = set(s.lower() for s in job.required_skills.software_proficiency)
        matching_software = talent_software & job_software
        if matching_software:
            reasons.append(f"Matching software: {', '.join(list(matching_software)[:3])}")
            exact_match_score += len(matching_software) / max(len(job_software), 1) * 0.3
        
        talent_certs = set(c.lower() for c in talent.skills.certifications)
        job_certs = set(c.lower() for c in job.required_skills.certifications)
        matching_certs = talent_certs & job_certs
        if matching_certs:
            reasons.append(f"Matching certifications: {', '.join(list(matching_certs)[:2])}")
            exact_match_score += len(matching_certs) / max(len(job_certs), 1) * 0.3
        
        final_score = (embedding_score * 0.6) + (exact_match_score * 0.4)
        
        return min(final_score, 1.0), reasons
    
    def compute_experience_similarity(
        self,
        talent: CareerDigitalTwin,
        job: JobRequest,
    ) -> Tuple[float, List[str]]:
        """
        Compute experience similarity score.
        Returns score (0-1) and list of matching reasons.
        """
        reasons = []
        scores = []
        
        if job.required_experience.years_experience > 0:
            exp_ratio = min(
                talent.experience.years_experience / job.required_experience.years_experience,
                1.5
            )
            exp_score = min(exp_ratio, 1.0)
            scores.append(exp_score * 1.5)
            
            if exp_ratio >= 1.0:
                reasons.append(f"Meets experience requirement ({talent.experience.years_experience} years)")
            elif exp_ratio >= 0.7:
                reasons.append(f"Close to experience requirement ({talent.experience.years_experience}/{job.required_experience.years_experience} years)")
        
        talent_text = talent.experience.to_text()
        job_text = job.required_experience.to_text()
        
        if talent_text and job_text:
            similarity = _compute_text_similarity(talent_text, job_text)
            scores.append(similarity)
        
        talent_disciplines = set(d.lower() for d in talent.experience.disciplines)
        job_disciplines = set(d.lower() for d in job.required_experience.disciplines)
        matching_disciplines = talent_disciplines & job_disciplines
        if matching_disciplines:
            reasons.append(f"Matching disciplines: {', '.join(list(matching_disciplines)[:2])}")
            scores.append(len(matching_disciplines) / max(len(job_disciplines), 1))
        
        talent_projects = set(p.lower() for p in talent.experience.project_types)
        job_projects = set(p.lower() for p in job.required_experience.project_types)
        matching_projects = talent_projects & job_projects
        if matching_projects:
            reasons.append(f"Matching project types: {', '.join(list(matching_projects)[:2])}")
            scores.append(len(matching_projects) / max(len(job_projects), 1))
        
        final_score = np.mean(scores) if scores else 0.0
        return min(final_score, 1.0), reasons
    
    def compute_cultural_similarity(
        self,
        talent: CareerDigitalTwin,
        job: JobRequest,
    ) -> Tuple[float, List[str]]:
        """
        Compute cultural fit similarity score using normalized vectors.
        Returns score (0-1) and list of matching reasons.
        """
        if not self.flags.culture_matching_enabled:
            return 0.5, ["Culture matching disabled"]
        
        reasons = []
        
        talent_profile = {
            "work_style": talent.culture.work_style,
            "values": talent.culture.values,
            "archetype": talent.culture.archetype,
        }
        
        job_profile = {
            "work_style": job.cultural_fit.work_style,
            "values": job.cultural_fit.values,
            "archetype": job.cultural_fit.archetype,
        }
        
        vector_similarity = compute_cultural_similarity(talent_profile, job_profile)
        
        text_similarity = 0.0
        talent_text = talent.culture.to_text()
        job_text = job.cultural_fit.to_text()
        if talent_text and job_text:
            text_similarity = _compute_text_similarity(talent_text, job_text)
        
        talent_values = set(v.lower() for v in talent.culture.values)
        job_values = set(v.lower() for v in job.cultural_fit.values)
        matching_values = talent_values & job_values
        if matching_values:
            reasons.append(f"Shared values: {', '.join(list(matching_values)[:2])}")
        
        if talent.culture.archetype and job.cultural_fit.archetype:
            if talent.culture.archetype.lower() == job.cultural_fit.archetype.lower():
                reasons.append(f"Matching archetype: {talent.culture.archetype}")
        
        final_score = (vector_similarity * 0.5) + (text_similarity * 0.5)
        
        return min(final_score, 1.0), reasons
    
    def compute_constraints_score(
        self,
        talent: CareerDigitalTwin,
        job: JobRequest,
    ) -> Tuple[float, List[str]]:
        """
        Compute constraints compatibility score (location, salary, etc.).
        Returns score (0-1) and list of matching reasons.
        """
        scores = []
        reasons = []
        
        if job.remote_allowed:
            scores.append(1.0)
            reasons.append("Remote work available")
        elif talent.location and job.location:
            if talent.location.lower() == job.location.lower():
                scores.append(1.0)
                reasons.append(f"Location match: {talent.location}")
            else:
                scores.append(0.3)
        else:
            scores.append(0.7)
        
        if talent.salary_expectation_min and job.salary_max:
            if talent.salary_expectation_min <= job.salary_max:
                scores.append(1.0)
                reasons.append("Salary expectations align")
            elif talent.salary_expectation_min <= job.salary_max * 1.1:
                scores.append(0.7)
                reasons.append("Salary expectations close")
            else:
                scores.append(0.3)
        else:
            scores.append(0.8)
        
        return np.mean(scores) if scores else 0.5, reasons
    
    def match(
        self,
        talent: CareerDigitalTwin,
        job: JobRequest,
    ) -> MatchResult:
        """
        Compute comprehensive match between a talent and a job.
        Returns MatchResult with detailed scores and reasons.
        100% deterministic - NO LLM calls.
        """
        start_time = time.time()
        
        skills_score, skills_reasons = self.compute_skills_similarity(talent, job)
        exp_score, exp_reasons = self.compute_experience_similarity(talent, job)
        culture_score, culture_reasons = self.compute_cultural_similarity(talent, job)
        constraints_score, constraints_reasons = self.compute_constraints_score(talent, job)
        
        total_score = (
            skills_score * self.weights["skills"] +
            exp_score * self.weights["experience"] +
            culture_score * self.weights["culture"] +
            constraints_score * self.weights["constraints"]
        )
        
        all_reasons = skills_reasons + exp_reasons + culture_reasons + constraints_reasons
        
        duration_ms = (time.time() - start_time) * 1000
        
        if self.flags.audit_logging_enabled:
            log_match_event(
                talent_id=talent.id,
                job_id=job.id,
                weights=self.weights,
                component_scores={
                    "skills": round(skills_score, 4),
                    "experience": round(exp_score, 4),
                    "culture": round(culture_score, 4),
                    "constraints": round(constraints_score, 4),
                },
                total_score=round(total_score, 4),
                duration_ms=duration_ms,
                flags_used=self.flags.to_dict(),
            )
        
        return MatchResult(
            talent_id=talent.id,
            job_id=job.id,
            score=MatchScore(
                skills_score=skills_score,
                experience_score=exp_score,
                culture_score=culture_score,
                constraints_score=constraints_score,
                total_score=total_score,
            ),
            match_reasons=all_reasons[:5],
        )
    
    def match_batch(
        self,
        talents: List[CareerDigitalTwin],
        job: JobRequest,
    ) -> List[MatchResult]:
        """Match multiple talents against a single job."""
        return [self.match(talent, job) for talent in talents]


def compute_match_score(
    talent: CareerDigitalTwin,
    job: JobRequest,
    weights: Optional[Dict[str, float]] = None,
) -> MatchResult:
    """Convenience function to compute match score."""
    engine = MatchingEngine(weights)
    return engine.match(talent, job)


def rank_candidates(
    talents: List[CareerDigitalTwin],
    job: JobRequest,
    top_k: int = 10,
    weights: Optional[Dict[str, float]] = None,
) -> List[MatchResult]:
    """
    Rank candidates for a job posting.
    Returns top_k matches sorted by total score descending.
    """
    engine = MatchingEngine(weights)
    results = engine.match_batch(talents, job)
    results.sort(key=lambda r: r.score.total_score, reverse=True)
    return results[:top_k]


def rank_jobs(
    talent: CareerDigitalTwin,
    jobs: List[JobRequest],
    top_k: int = 10,
    weights: Optional[Dict[str, float]] = None,
) -> List[MatchResult]:
    """
    Rank jobs for a talent.
    Returns top_k matches sorted by total score descending.
    """
    engine = MatchingEngine(weights)
    results = [engine.match(talent, job) for job in jobs]
    results.sort(key=lambda r: r.score.total_score, reverse=True)
    return results[:top_k]
