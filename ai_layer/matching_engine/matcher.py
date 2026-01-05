"""
Matching Engine Module
Pure Python deterministic matching logic
Weighted scoring: Skills 40%, Experience 30%, Culture 20%, Constraints 10%
NO LLM inside scoring logic
"""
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
from ai_layer.embeddings import get_embedding, compute_similarity


class MatchingEngine:
    """
    Deterministic matching engine for talent-to-job matching.
    Uses embedding-based similarity with weighted scoring.
    """
    
    def __init__(self, weights: Optional[Dict[str, float]] = None):
        self.weights = weights or MATCH_WEIGHTS
        self._validate_weights()
    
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
        
        talent_emb = get_embedding(talent_text)
        job_emb = get_embedding(job_text)
        
        similarity = compute_similarity(talent_emb, job_emb)
        normalized = (similarity + 1) / 2
        
        reasons = []
        
        talent_skills_set = set(s.lower() for s in talent.skills.technical_skills)
        job_skills_set = set(s.lower() for s in job.required_skills.technical_skills)
        matching_skills = talent_skills_set & job_skills_set
        if matching_skills:
            reasons.append(f"Matching technical skills: {', '.join(list(matching_skills)[:3])}")
        
        talent_software = set(s.lower() for s in talent.skills.software_proficiency)
        job_software = set(s.lower() for s in job.required_skills.software_proficiency)
        matching_software = talent_software & job_software
        if matching_software:
            reasons.append(f"Matching software: {', '.join(list(matching_software)[:3])}")
        
        talent_certs = set(c.lower() for c in talent.skills.certifications)
        job_certs = set(c.lower() for c in job.required_skills.certifications)
        matching_certs = talent_certs & job_certs
        if matching_certs:
            reasons.append(f"Matching certifications: {', '.join(list(matching_certs)[:2])}")
        
        return normalized, reasons
    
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
            scores.append(exp_score)
            
            if exp_ratio >= 1.0:
                reasons.append(f"Meets experience requirement ({talent.experience.years_experience} years)")
            elif exp_ratio >= 0.7:
                reasons.append(f"Close to experience requirement ({talent.experience.years_experience}/{job.required_experience.years_experience} years)")
        
        talent_text = talent.experience.to_text()
        job_text = job.required_experience.to_text()
        
        if talent_text and job_text:
            talent_emb = get_embedding(talent_text)
            job_emb = get_embedding(job_text)
            similarity = compute_similarity(talent_emb, job_emb)
            normalized = (similarity + 1) / 2
            scores.append(normalized)
        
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
        
        return np.mean(scores) if scores else 0.0, reasons
    
    def compute_cultural_similarity(
        self,
        talent: CareerDigitalTwin,
        job: JobRequest,
    ) -> Tuple[float, List[str]]:
        """
        Compute cultural fit similarity score.
        Returns score (0-1) and list of matching reasons.
        """
        talent_text = talent.culture.to_text()
        job_text = job.cultural_fit.to_text()
        
        if not talent_text or not job_text:
            return 0.5, []
        
        talent_emb = get_embedding(talent_text)
        job_emb = get_embedding(job_text)
        
        similarity = compute_similarity(talent_emb, job_emb)
        normalized = (similarity + 1) / 2
        
        reasons = []
        
        talent_values = set(v.lower() for v in talent.culture.values)
        job_values = set(v.lower() for v in job.cultural_fit.values)
        matching_values = talent_values & job_values
        if matching_values:
            reasons.append(f"Shared values: {', '.join(list(matching_values)[:2])}")
        
        if talent.culture.archetype and job.cultural_fit.archetype:
            if talent.culture.archetype.lower() == job.cultural_fit.archetype.lower():
                reasons.append(f"Matching archetype: {talent.culture.archetype}")
        
        return normalized, reasons
    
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
        """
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
