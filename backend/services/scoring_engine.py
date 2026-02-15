import json
from backend.database import fetch_one, execute_returning


def compute_technical_score(profile: dict) -> float:
    score = 0.0
    skills = profile.get("skills_json") or []
    if isinstance(skills, str):
        skills = json.loads(skills)
    tools = profile.get("tools_json") or []
    if isinstance(tools, str):
        tools = json.loads(tools)

    skill_count = len(skills) if isinstance(skills, list) else 0
    tool_count = len(tools) if isinstance(tools, list) else 0

    score += min(skill_count * 5, 40)
    score += min(tool_count * 5, 20)

    years = profile.get("years_experience") or 0
    score += min(years * 4, 20)

    experience = profile.get("experience_json") or []
    if isinstance(experience, str):
        experience = json.loads(experience)
    if isinstance(experience, list):
        score += min(len(experience) * 5, 20)

    return min(round(score, 1), 100.0)


def compute_experience_depth(profile: dict) -> float:
    score = 0.0
    years = profile.get("years_experience") or 0
    experience = profile.get("experience_json") or []
    if isinstance(experience, str):
        experience = json.loads(experience)
    education = profile.get("education_json") or []
    if isinstance(education, str):
        education = json.loads(education)

    if years >= 10:
        score += 35
    elif years >= 5:
        score += 25
    elif years >= 2:
        score += 15
    else:
        score += 5

    if isinstance(experience, list):
        exp_text = " ".join(
            [e.get("description", "") if isinstance(e, dict) else str(e) for e in experience]
        ).lower()
        leadership_terms = ["managed", "led", "directed", "supervised", "head", "chief", "principal", "senior"]
        leadership_count = sum(1 for t in leadership_terms if t in exp_text)
        score += min(leadership_count * 5, 25)

        score += min(len(experience) * 5, 20)

    if isinstance(education, list):
        edu_text = " ".join(education).lower() if education else ""
        if any(w in edu_text for w in ["phd", "doctorate", "ph.d"]):
            score += 20
        elif any(w in edu_text for w in ["master", "msc", "mba", "m.sc"]):
            score += 15
        elif any(w in edu_text for w in ["bachelor", "bsc", "b.sc", "b.eng"]):
            score += 10

    return min(round(score, 1), 100.0)


def compute_behavioral_alignment(profile: dict) -> float:
    behavior = fetch_one(
        "SELECT * FROM behavior_scores WHERE candidate_id = %s",
        (profile.get("candidate_id"),)
    )
    if not behavior:
        return 50.0

    weights = {
        "openness": 0.15,
        "conscientiousness": 0.30,
        "extraversion": 0.15,
        "agreeableness": 0.20,
        "neuroticism": 0.20,
    }
    score = 0.0
    for trait, weight in weights.items():
        val = behavior.get(trait) or 50
        if trait == "neuroticism":
            score += (100 - val) * weight
        else:
            score += val * weight

    return min(round(score, 1), 100.0)


def compute_cognitive_score(profile: dict) -> float:
    cognitive = fetch_one(
        "SELECT * FROM cognitive_scores WHERE candidate_id = %s",
        (profile.get("candidate_id"),)
    )
    if not cognitive:
        return 50.0

    logical = cognitive.get("logical_score") or 50
    reasoning = cognitive.get("reasoning_score") or 50
    return min(round((logical * 0.5 + reasoning * 0.5), 1), 100.0)


def generate_justification(
    candidate_name: str,
    technical: float,
    cognitive: float,
    behavioral: float,
    experience: float,
    final_score: float,
    profile: dict
) -> dict:
    evidence = []
    skills = profile.get("skills_json") or []
    if isinstance(skills, str):
        skills = json.loads(skills)

    if isinstance(skills, list) and skills:
        evidence.append({
            "category": "Technical Skills",
            "finding": f"Demonstrated proficiency in {len(skills)} skills: {', '.join(skills[:8])}",
            "impact": "positive" if len(skills) >= 5 else "neutral"
        })

    years = profile.get("years_experience") or 0
    evidence.append({
        "category": "Experience",
        "finding": f"{years} years of professional experience",
        "impact": "positive" if years >= 3 else "neutral"
    })

    if profile.get("last_position"):
        evidence.append({
            "category": "Current Role",
            "finding": f"Most recent position: {profile['last_position']} at {profile.get('last_employer', 'N/A')}",
            "impact": "positive"
        })

    risk_factors = []
    if technical < 40:
        risk_factors.append("Below-average technical skill coverage")
    if experience < 30:
        risk_factors.append("Limited professional experience depth")
    if behavioral < 40:
        risk_factors.append("Potential behavioral alignment concerns")

    growth_indicators = []
    if technical > 70:
        growth_indicators.append("Strong technical foundation for role progression")
    if cognitive > 70:
        growth_indicators.append("High cognitive ability supports rapid learning")
    if experience > 60:
        growth_indicators.append("Solid experience base with leadership indicators")

    if final_score >= 75:
        recommendation = "Strongly Recommended"
        confidence = "High"
    elif final_score >= 55:
        recommendation = "Recommended with Reservations"
        confidence = "Medium"
    elif final_score >= 35:
        recommendation = "Consider for Development Role"
        confidence = "Low"
    else:
        recommendation = "Not Recommended at This Time"
        confidence = "Low"

    return {
        "candidate_name": candidate_name,
        "overall_score": final_score,
        "technical_readiness": technical,
        "cognitive_ability": cognitive,
        "behavioral_fit": behavioral,
        "experience_depth": experience,
        "evidence_summary": evidence,
        "recommendation": recommendation,
        "confidence_level": confidence,
        "risk_factors": risk_factors,
        "growth_indicators": growth_indicators,
    }


async def compute_potential_score(candidate_id: str) -> dict:
    profile = fetch_one(
        """SELECT cp.*, c.name as candidate_name FROM candidate_profiles cp
           JOIN candidates c ON c.id = cp.candidate_id
           WHERE cp.candidate_id = %s""",
        (candidate_id,)
    )
    if not profile:
        raise ValueError("Candidate profile not found")

    technical = compute_technical_score(profile)
    experience = compute_experience_depth(profile)
    behavioral = compute_behavioral_alignment(profile)
    cognitive = compute_cognitive_score(profile)

    final = round(
        technical * 0.30 +
        cognitive * 0.20 +
        behavioral * 0.20 +
        experience * 0.30,
        1
    )

    justification = generate_justification(
        profile["candidate_name"], technical, cognitive,
        behavioral, experience, final, profile
    )

    execute_returning(
        """INSERT INTO potential_scores
           (candidate_id, technical_score, cognitive_score, behavioral_alignment,
            experience_depth, final_potential_score, justification_json)
           VALUES (%s, %s, %s, %s, %s, %s, %s)
           ON CONFLICT (candidate_id) DO UPDATE SET
           technical_score = EXCLUDED.technical_score,
           cognitive_score = EXCLUDED.cognitive_score,
           behavioral_alignment = EXCLUDED.behavioral_alignment,
           experience_depth = EXCLUDED.experience_depth,
           final_potential_score = EXCLUDED.final_potential_score,
           justification_json = EXCLUDED.justification_json
           RETURNING candidate_id""",
        (candidate_id, technical, cognitive, behavioral, experience, final, json.dumps(justification))
    )

    return justification
