import math
import json
from backend.database import fetch_all, fetch_one, execute, execute_returning

PROFICIENCY_BANDS = {
    "beginning": (1, 100),
    "developing": (101, 200),
    "accomplished": (201, 300),
}


def get_proficiency_band(score: float) -> str:
    if score <= 100:
        return "beginning"
    elif score <= 200:
        return "developing"
    else:
        return "accomplished"


def compute_domain_proficiency(candidate_id: str) -> list[dict]:
    skill_scores = fetch_all(
        """SELECT css.ability, css.confidence, css.attempts_count,
                  css.skill_id, css.classification,
                  s.category AS domain
           FROM candidate_skill_scores css
           JOIN skills s ON s.id = css.skill_id
           WHERE css.candidate_id = %s""",
        (candidate_id,)
    )

    if not skill_scores:
        return []

    domains: dict[str, list[dict]] = {}
    for row in skill_scores:
        domain = row.get("domain") or "General"
        domains.setdefault(domain, []).append(row)

    results = []

    for domain_name, skills in domains.items():
        abilities = []
        confidences = []
        skill_count = len(skills)
        assessed_skill_count = 0

        for s in skills:
            ability = float(s["ability"]) if s.get("ability") else 0.0
            confidence = float(s["confidence"]) if s.get("confidence") else 0.0
            attempts = s.get("attempts_count") or 0

            abilities.append(ability)
            confidences.append(confidence)

            if attempts > 0:
                assessed_skill_count += 1

        mean_ability = sum(abilities) / len(abilities) if abilities else 0.0
        raw_score = round(mean_ability * 300, 1)
        proficiency_band = get_proficiency_band(raw_score)

        if assessed_skill_count > 0 and confidences:
            avg_confidence = sum(confidences) / len(confidences)
            se = avg_confidence * math.sqrt(assessed_skill_count)
            confidence_lower = round(max(0, raw_score - 1.96 * se * 300), 1)
            confidence_upper = round(min(300, raw_score + 1.96 * se * 300), 1)
        else:
            confidence_lower = 0.0
            confidence_upper = 0.0

        execute_returning(
            """INSERT INTO domain_proficiency
               (candidate_id, domain_name, raw_score, proficiency_band,
                confidence_lower, confidence_upper, skill_count, assessed_skill_count, updated_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW())
               ON CONFLICT (candidate_id, domain_name) DO UPDATE SET
                 raw_score = EXCLUDED.raw_score,
                 proficiency_band = EXCLUDED.proficiency_band,
                 confidence_lower = EXCLUDED.confidence_lower,
                 confidence_upper = EXCLUDED.confidence_upper,
                 skill_count = EXCLUDED.skill_count,
                 assessed_skill_count = EXCLUDED.assessed_skill_count,
                 updated_at = NOW()
               RETURNING *""",
            (candidate_id, domain_name, raw_score, proficiency_band,
             confidence_lower, confidence_upper, skill_count, assessed_skill_count)
        )

        results.append({
            "candidate_id": candidate_id,
            "domain_name": domain_name,
            "raw_score": raw_score,
            "proficiency_band": proficiency_band,
            "confidence_lower": confidence_lower,
            "confidence_upper": confidence_upper,
            "skill_count": skill_count,
            "assessed_skill_count": assessed_skill_count,
        })

    return results


def get_candidate_domains(candidate_id: str) -> list[dict]:
    rows = fetch_all(
        """SELECT * FROM domain_proficiency
           WHERE candidate_id = %s
           ORDER BY raw_score DESC""",
        (candidate_id,)
    )
    return rows


def get_domain_breakdown(candidate_id: str, domain_name: str) -> dict:
    domain_record = fetch_one(
        """SELECT * FROM domain_proficiency
           WHERE candidate_id = %s AND domain_name = %s""",
        (candidate_id, domain_name)
    )

    contributing_skills = fetch_all(
        """SELECT css.skill_id, css.ability, css.confidence, css.attempts_count,
                  css.classification, css.direct_score, css.inferred_score,
                  css.mastery_probability, css.confidence_band,
                  s.name AS skill_name, s.category
           FROM candidate_skill_scores css
           JOIN skills s ON s.id = css.skill_id
           WHERE css.candidate_id = %s AND s.category = %s""",
        (candidate_id, domain_name)
    )

    return {
        "domain": domain_record or {},
        "skills": contributing_skills,
    }
