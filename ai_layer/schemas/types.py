"""
JSON Schemas for AI Layer
Typed schemas for matching inputs/outputs
"""
from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any
from enum import Enum
import json


class MatchType(str, Enum):
    TALENT_TO_JOB = "talent_to_job"
    JOB_TO_TALENT = "job_to_talent"


@dataclass
class SkillProfile:
    technical_skills: List[str] = field(default_factory=list)
    software_proficiency: List[str] = field(default_factory=list)
    certifications: List[str] = field(default_factory=list)
    
    def to_text(self) -> str:
        parts = []
        if self.technical_skills:
            parts.append(f"Technical skills: {', '.join(self.technical_skills)}")
        if self.software_proficiency:
            parts.append(f"Software: {', '.join(self.software_proficiency)}")
        if self.certifications:
            parts.append(f"Certifications: {', '.join(self.certifications)}")
        return ". ".join(parts) if parts else ""


@dataclass
class ExperienceProfile:
    years_experience: int = 0
    disciplines: List[str] = field(default_factory=list)
    project_types: List[str] = field(default_factory=list)
    seniority_level: str = ""
    
    def to_text(self) -> str:
        parts = []
        if self.years_experience:
            parts.append(f"{self.years_experience} years experience")
        if self.disciplines:
            parts.append(f"Disciplines: {', '.join(self.disciplines)}")
        if self.project_types:
            parts.append(f"Project types: {', '.join(self.project_types)}")
        if self.seniority_level:
            parts.append(f"Level: {self.seniority_level}")
        return ". ".join(parts) if parts else ""


@dataclass
class CulturalProfile:
    work_style: str = ""
    values: List[str] = field(default_factory=list)
    preferences: List[str] = field(default_factory=list)
    archetype: str = ""
    
    def to_text(self) -> str:
        parts = []
        if self.work_style:
            parts.append(f"Work style: {self.work_style}")
        if self.values:
            parts.append(f"Values: {', '.join(self.values)}")
        if self.preferences:
            parts.append(f"Preferences: {', '.join(self.preferences)}")
        if self.archetype:
            parts.append(f"Archetype: {self.archetype}")
        return ". ".join(parts) if parts else ""


@dataclass
class CareerDigitalTwin:
    id: str
    full_name: str
    email: str
    skills: SkillProfile = field(default_factory=SkillProfile)
    experience: ExperienceProfile = field(default_factory=ExperienceProfile)
    culture: CulturalProfile = field(default_factory=CulturalProfile)
    location: str = ""
    salary_expectation_min: Optional[int] = None
    salary_expectation_max: Optional[int] = None
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "CareerDigitalTwin":
        skills_data = data.get("skills", {})
        exp_data = data.get("experience", {})
        culture_data = data.get("culture", {})
        
        return cls(
            id=data.get("id", ""),
            full_name=data.get("full_name", ""),
            email=data.get("email", ""),
            skills=SkillProfile(
                technical_skills=skills_data.get("technical_skills", []),
                software_proficiency=skills_data.get("software_proficiency", []),
                certifications=skills_data.get("certifications", []),
            ),
            experience=ExperienceProfile(
                years_experience=exp_data.get("years_experience", 0),
                disciplines=exp_data.get("disciplines", []),
                project_types=exp_data.get("project_types", []),
                seniority_level=exp_data.get("seniority_level", ""),
            ),
            culture=CulturalProfile(
                work_style=culture_data.get("work_style", ""),
                values=culture_data.get("values", []),
                preferences=culture_data.get("preferences", []),
                archetype=culture_data.get("archetype", ""),
            ),
            location=data.get("location", ""),
            salary_expectation_min=data.get("salary_expectation_min"),
            salary_expectation_max=data.get("salary_expectation_max"),
        )


@dataclass
class JobRequest:
    id: str
    title: str
    company: str
    required_skills: SkillProfile = field(default_factory=SkillProfile)
    required_experience: ExperienceProfile = field(default_factory=ExperienceProfile)
    cultural_fit: CulturalProfile = field(default_factory=CulturalProfile)
    location: str = ""
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    remote_allowed: bool = False
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "JobRequest":
        skills_data = data.get("required_skills", {})
        exp_data = data.get("required_experience", {})
        culture_data = data.get("cultural_fit", {})
        
        return cls(
            id=data.get("id", ""),
            title=data.get("title", ""),
            company=data.get("company", ""),
            required_skills=SkillProfile(
                technical_skills=skills_data.get("technical_skills", []),
                software_proficiency=skills_data.get("software_proficiency", []),
                certifications=skills_data.get("certifications", []),
            ),
            required_experience=ExperienceProfile(
                years_experience=exp_data.get("years_experience", 0),
                disciplines=exp_data.get("disciplines", []),
                project_types=exp_data.get("project_types", []),
                seniority_level=exp_data.get("seniority_level", ""),
            ),
            cultural_fit=CulturalProfile(
                work_style=culture_data.get("work_style", ""),
                values=culture_data.get("values", []),
                preferences=culture_data.get("preferences", []),
                archetype=culture_data.get("archetype", ""),
            ),
            location=data.get("location", ""),
            salary_min=data.get("salary_min"),
            salary_max=data.get("salary_max"),
            remote_allowed=data.get("remote_allowed", False),
        )


@dataclass
class MatchScore:
    skills_score: float
    experience_score: float
    culture_score: float
    constraints_score: float
    total_score: float
    
    def to_dict(self) -> Dict[str, float]:
        return {
            "skills_score": round(self.skills_score, 4),
            "experience_score": round(self.experience_score, 4),
            "culture_score": round(self.culture_score, 4),
            "constraints_score": round(self.constraints_score, 4),
            "total_score": round(self.total_score, 4),
        }


@dataclass
class MatchResult:
    talent_id: str
    job_id: str
    score: MatchScore
    explanation: Optional[str] = None
    match_reasons: List[str] = field(default_factory=list)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "talent_id": self.talent_id,
            "job_id": self.job_id,
            "score": self.score.to_dict(),
            "explanation": self.explanation,
            "match_reasons": self.match_reasons,
        }


MATCH_WEIGHTS = {
    "skills": 0.40,
    "experience": 0.30,
    "culture": 0.20,
    "constraints": 0.10,
}


LLM_EXPLANATION_PROMPT = """You are an AEC industry hiring expert. Given the match data below, provide a brief professional explanation of why this candidate matches this job.

CANDIDATE PROFILE:
{candidate_profile}

JOB REQUIREMENTS:
{job_requirements}

MATCH SCORES:
- Skills Match: {skills_score}%
- Experience Match: {experience_score}%
- Cultural Fit: {culture_score}%
- Constraints Match: {constraints_score}%
- Overall Score: {total_score}%

OUTPUT FORMAT (JSON only, no other text):
{{
  "explanation": "2-3 sentence professional explanation",
  "top_strengths": ["strength1", "strength2", "strength3"],
  "potential_gaps": ["gap1", "gap2"]
}}
"""
