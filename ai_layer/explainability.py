"""
Role-Based Explainability Templates
Generates deterministic explanations for AEC industry roles
LLMs are ONLY used for optional natural language enhancement
"""
from typing import Dict, List, Any, Optional
from dataclasses import dataclass

AEC_ROLE_TEMPLATES = {
    "bim_manager": {
        "role_context": "BIM Manager position requiring coordination across disciplines",
        "key_skills": ["Revit", "Navisworks", "BIM 360", "coordination"],
        "experience_focus": "cross-discipline coordination and project leadership",
        "culture_emphasis": "collaborative leadership and quality standards",
        "strengths_prefix": "demonstrates strong BIM leadership through",
        "gaps_prefix": "may need development in",
    },
    "structural_engineer": {
        "role_context": "Structural Engineering role requiring technical precision",
        "key_skills": ["structural analysis", "ETABS", "SAP2000", "Revit Structure"],
        "experience_focus": "structural design and code compliance",
        "culture_emphasis": "analytical rigor and attention to detail",
        "strengths_prefix": "shows engineering excellence in",
        "gaps_prefix": "could strengthen knowledge in",
    },
    "mep_engineer": {
        "role_context": "MEP Engineering position across mechanical, electrical, and plumbing",
        "key_skills": ["Revit MEP", "AutoCAD MEP", "HVAC design", "electrical systems"],
        "experience_focus": "integrated MEP design and coordination",
        "culture_emphasis": "systems thinking and team collaboration",
        "strengths_prefix": "excels in MEP discipline through",
        "gaps_prefix": "opportunity to expand",
    },
    "architect": {
        "role_context": "Architecture role blending design creativity with technical execution",
        "key_skills": ["Revit Architecture", "SketchUp", "design development", "visualization"],
        "experience_focus": "architectural design and project delivery",
        "culture_emphasis": "creative problem-solving and design quality",
        "strengths_prefix": "brings architectural vision through",
        "gaps_prefix": "could expand capabilities in",
    },
    "project_manager": {
        "role_context": "Project Management role requiring leadership and coordination",
        "key_skills": ["project planning", "stakeholder management", "BIM coordination"],
        "experience_focus": "project delivery and team leadership",
        "culture_emphasis": "leadership, communication, and deadline management",
        "strengths_prefix": "demonstrates project leadership through",
        "gaps_prefix": "may benefit from experience in",
    },
    "revit_specialist": {
        "role_context": "Revit Specialist role focused on BIM modeling and family creation",
        "key_skills": ["Revit", "family creation", "templates", "standards"],
        "experience_focus": "advanced Revit capabilities and standards development",
        "culture_emphasis": "technical precision and knowledge sharing",
        "strengths_prefix": "shows Revit expertise through",
        "gaps_prefix": "could develop further in",
    },
    "default": {
        "role_context": "AEC industry position",
        "key_skills": ["BIM", "CAD", "project coordination"],
        "experience_focus": "relevant industry experience",
        "culture_emphasis": "professional collaboration",
        "strengths_prefix": "demonstrates capability through",
        "gaps_prefix": "may need to develop",
    },
}


@dataclass
class ExplanationContext:
    role: str
    template: Dict[str, Any]
    match_score: float
    skills_score: float
    experience_score: float
    culture_score: float
    constraints_score: float
    matched_skills: List[str]
    matched_experience: List[str]
    talent_name: str
    company_name: str


def get_role_template(role_title: str) -> Dict[str, Any]:
    role_key = role_title.lower().strip().replace(" ", "_")
    
    if role_key in AEC_ROLE_TEMPLATES:
        return AEC_ROLE_TEMPLATES[role_key]
    
    for key, template in AEC_ROLE_TEMPLATES.items():
        if key in role_key or role_key in key:
            return template
    
    for key, template in AEC_ROLE_TEMPLATES.items():
        for skill in template["key_skills"]:
            if skill.lower() in role_key:
                return template
    
    return AEC_ROLE_TEMPLATES["default"]


def generate_score_descriptor(score: float) -> str:
    if score >= 0.85:
        return "excellent"
    elif score >= 0.70:
        return "strong"
    elif score >= 0.55:
        return "good"
    elif score >= 0.40:
        return "moderate"
    else:
        return "developing"


def generate_deterministic_explanation(
    context: ExplanationContext,
) -> Dict[str, Any]:
    template = context.template
    score_desc = generate_score_descriptor(context.match_score)
    pct = int(context.match_score * 100)
    
    skill_desc = generate_score_descriptor(context.skills_score)
    exp_desc = generate_score_descriptor(context.experience_score)
    culture_desc = generate_score_descriptor(context.culture_score)
    
    summary = (
        f"{context.talent_name} shows {score_desc} alignment ({pct}%) "
        f"for the {context.role} position at {context.company_name}. "
    )
    
    if context.skills_score >= 0.6:
        summary += f"Technical skills alignment is {skill_desc}. "
    if context.experience_score >= 0.6:
        summary += f"Experience relevance is {exp_desc}. "
    if context.culture_score >= 0.6:
        summary += f"Cultural fit indicators are {culture_desc}. "
    
    strengths = []
    
    if context.skills_score >= 0.7:
        if context.matched_skills:
            strengths.append(f"{template['strengths_prefix']} {', '.join(context.matched_skills[:3])}")
        else:
            strengths.append(f"{template['strengths_prefix']} strong {template['experience_focus']}")
    
    if context.experience_score >= 0.7:
        strengths.append(f"Relevant experience in {template['experience_focus']}")
    
    if context.culture_score >= 0.7:
        strengths.append(f"Demonstrates {template['culture_emphasis']}")
    
    if context.constraints_score >= 0.8:
        strengths.append("Location and salary expectations align well")
    
    if not strengths:
        if context.matched_experience:
            strengths.append(f"Background includes {', '.join(context.matched_experience[:2])}")
        else:
            strengths.append("Shows potential for the role")
    
    gaps = []
    
    if context.skills_score < 0.5:
        missing = set(template["key_skills"]) - set(s.lower() for s in context.matched_skills)
        if missing:
            gaps.append(f"{template['gaps_prefix']} {', '.join(list(missing)[:2])}")
        else:
            gaps.append(f"{template['gaps_prefix']} some required technical skills")
    
    if context.experience_score < 0.5:
        gaps.append(f"Experience level differs from {template['experience_focus']} requirements")
    
    if context.culture_score < 0.5:
        gaps.append(f"Cultural alignment with {template['culture_emphasis']} needs exploration")
    
    if context.constraints_score < 0.5:
        gaps.append("Location or compensation expectations may need discussion")
    
    return {
        "success": True,
        "explanation": summary.strip(),
        "top_strengths": strengths[:4],
        "potential_gaps": gaps[:3],
        "role_context": template["role_context"],
        "fallback_used": False,
        "template_used": context.role.lower().replace(" ", "_"),
    }


def generate_explanation_for_match(
    talent_id: str,
    talent_name: str,
    job_id: str,
    job_title: str,
    company_name: str,
    scores: Dict[str, float],
    matched_skills: List[str],
    matched_experience: List[str],
) -> Dict[str, Any]:
    template = get_role_template(job_title)
    
    context = ExplanationContext(
        role=job_title,
        template=template,
        match_score=scores.get("total_score", 0),
        skills_score=scores.get("skills_score", 0),
        experience_score=scores.get("experience_score", 0),
        culture_score=scores.get("culture_score", 0),
        constraints_score=scores.get("constraints_score", 0),
        matched_skills=matched_skills,
        matched_experience=matched_experience,
        talent_name=talent_name or "Candidate",
        company_name=company_name or "Company",
    )
    
    return generate_deterministic_explanation(context)
