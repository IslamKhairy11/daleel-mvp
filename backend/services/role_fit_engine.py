from backend.database import fetch_all, fetch_one
from backend.services.skill_classifier import classify_candidate_skills
from backend.services.domain_proficiency import compute_domain_proficiency


def compute_role_fit(candidate_id: str, role_id: str) -> dict:
    role = fetch_one("SELECT * FROM roles WHERE id = %s", (role_id,))
    if not role:
        return {
            "candidate_id": candidate_id,
            "role_id": role_id,
            "role_name": "Unknown",
            "fit_score": 0.0,
            "skill_coverage_pct": 0.0,
            "risk_flags": ["role_not_found"],
            "skill_breakdown": [],
            "domain_proficiencies": [],
            "narrative_justification": "Role not found.",
        }

    role_name = role.get("title") or role.get("name") or "Unknown"

    role_skills = fetch_all(
        """SELECT rs.skill_id, rs.weight, s.name AS skill_name
           FROM role_skills rs
           JOIN skills s ON s.id = rs.skill_id
           WHERE rs.role_id = %s""",
        (role_id,)
    )

    classified_skills = classify_candidate_skills(candidate_id)
    domain_scores = compute_domain_proficiency(candidate_id)

    skill_map = {s["skill_id"]: s for s in classified_skills}

    weighted_sum = 0.0
    max_possible = 0.0
    skills_with_data = 0
    total_role_skills = len(role_skills)
    skill_breakdown = []
    risk_flags = []

    matched_classifications = []
    confidence_bands = []

    for rs in role_skills:
        skill_id = str(rs["skill_id"])
        weight = float(rs["weight"]) if rs.get("weight") else 1.0
        skill_name = rs.get("skill_name", "")

        max_possible += weight

        candidate_data = skill_map.get(skill_id)

        if candidate_data:
            mastery = float(candidate_data.get("mastery_probability", 0.0))
            classification = candidate_data.get("classification", "unclassified")
            candidate_ability = mastery
            gap_flag = mastery < 0.4
            weighted_sum += mastery * weight
            skills_with_data += 1
            matched_classifications.append(classification)
            confidence_bands.append(candidate_data.get("confidence_band", "low"))

            if weight >= 4 and mastery < 0.4:
                if "critical_skill_gap" not in risk_flags:
                    risk_flags.append("critical_skill_gap")
        else:
            candidate_ability = 0.0
            classification = "not_assessed"
            gap_flag = True

            if weight >= 4:
                if "critical_skill_gap" not in risk_flags:
                    risk_flags.append("critical_skill_gap")

        skill_breakdown.append({
            "name": skill_name,
            "weight": weight,
            "candidate_ability": round(candidate_ability, 4),
            "classification": classification,
            "gap_flag": gap_flag,
        })

    fit_score = round((weighted_sum / max_possible * 100), 1) if max_possible > 0 else 0.0
    skill_coverage_pct = round((skills_with_data / total_role_skills * 100), 1) if total_role_skills > 0 else 0.0

    if skill_coverage_pct < 50:
        risk_flags.append("low_coverage")

    if matched_classifications:
        potential_count = sum(
            1 for c in matched_classifications if c in ("potential_skill", "potential_gap")
        )
        if potential_count / len(matched_classifications) > 0.5:
            risk_flags.append("unverified_skills")

    if confidence_bands:
        low_count = sum(1 for b in confidence_bands if b == "low")
        if low_count / len(confidence_bands) > 0.5:
            risk_flags.append("low_confidence")

    narrative = generate_narrative(
        role_name, fit_score, skill_coverage_pct,
        risk_flags, skill_breakdown, domain_scores
    )

    return {
        "candidate_id": candidate_id,
        "role_id": role_id,
        "role_name": role_name,
        "fit_score": fit_score,
        "skill_coverage_pct": skill_coverage_pct,
        "risk_flags": risk_flags,
        "skill_breakdown": skill_breakdown,
        "domain_proficiencies": domain_scores,
        "narrative_justification": narrative,
    }


def generate_narrative(role_name, fit_score, skill_coverage_pct, risk_flags, skill_breakdown, domains) -> str:
    lines = []

    lines.append(
        f"Candidate demonstrates {fit_score}% fit for {role_name} with {skill_coverage_pct}% skill coverage."
    )

    strengths = [
        s for s in skill_breakdown
        if s["classification"] in ("verified_skill", "potential_skill") and s["candidate_ability"] >= 0.6
    ]
    if strengths:
        lines.append("")
        lines.append("Strengths:")
        for s in strengths:
            verified = "verified" if s["classification"] == "verified_skill" else "inferred"
            lines.append(f"  - {s['name']}: {round(s['candidate_ability'] * 100)}% mastery ({verified})")

    gaps = [s for s in skill_breakdown if s["gap_flag"]]
    if gaps:
        lines.append("")
        lines.append("Gaps:")
        for g in gaps:
            criticality = "critical" if g["weight"] >= 4 else "moderate" if g["weight"] >= 2 else "minor"
            lines.append(f"  - {g['name']}: {round(g['candidate_ability'] * 100)}% mastery ({criticality} priority, weight={g['weight']})")

    if domains:
        top_domains = sorted(domains, key=lambda d: d.get("raw_score", 0), reverse=True)[:3]
        if top_domains:
            lines.append("")
            lines.append("Domain Proficiencies:")
            for d in top_domains:
                lines.append(f"  - {d['domain_name']}: {d.get('proficiency_band', 'unknown')} (score: {d.get('raw_score', 0)})")

    if risk_flags:
        lines.append("")
        lines.append("Risk Factors:")
        flag_descriptions = {
            "critical_skill_gap": "One or more high-priority skills have low mastery.",
            "low_coverage": "Less than half of required skills have been assessed.",
            "unverified_skills": "Majority of matched skills are inferred rather than verified.",
            "low_confidence": "Overall confidence in skill assessments is low.",
            "role_not_found": "The specified role was not found.",
        }
        for flag in risk_flags:
            lines.append(f"  - {flag_descriptions.get(flag, flag)}")

    lines.append("")
    if fit_score >= 70:
        lines.append("Conclusion: Strong Fit - candidate is well-aligned with role requirements.")
    elif fit_score >= 40:
        lines.append("Conclusion: Moderate Fit - candidate shows potential but has notable gaps.")
    else:
        lines.append("Conclusion: Weak Fit - significant skill gaps exist relative to role requirements.")

    return "\n".join(lines)


def compare_candidates_for_role(candidate_ids: list, role_id: str) -> list[dict]:
    results = []
    for candidate_id in candidate_ids:
        fit = compute_role_fit(candidate_id, role_id)
        results.append({
            "candidate_id": fit["candidate_id"],
            "role_id": fit["role_id"],
            "role_name": fit["role_name"],
            "fit_score": fit["fit_score"],
            "risk_count": len(fit["risk_flags"]),
            "skill_coverage_pct": fit["skill_coverage_pct"],
            "risk_flags": fit["risk_flags"],
            "narrative_justification": fit["narrative_justification"],
        })

    results.sort(key=lambda x: x["fit_score"], reverse=True)
    return results
