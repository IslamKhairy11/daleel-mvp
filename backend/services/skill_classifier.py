import json
from backend.database import fetch_all, fetch_one, execute, execute_returning

MASTERY_THRESHOLD = 0.6


def infer_skill_from_adjacency(candidate_id: str, skill_id: str) -> float:
    deps = fetch_all(
        """SELECT sd.skill_id, sd.relationship_strength
           FROM skill_dependencies sd
           WHERE sd.prerequisite_skill_id = %s""",
        (skill_id,)
    )

    if not deps:
        return 0.0

    total_weight = 0.0
    weighted_sum = 0.0

    for dep in deps:
        dependent_skill_id = str(dep["skill_id"])
        strength = float(dep["relationship_strength"]) if dep["relationship_strength"] else 0.5

        score_row = fetch_one(
            "SELECT ability, attempts_count FROM candidate_skill_scores WHERE candidate_id = %s AND skill_id = %s",
            (candidate_id, dependent_skill_id)
        )

        if score_row and (score_row.get("attempts_count") or 0) > 0:
            ability = float(score_row["ability"]) if score_row["ability"] else 0.0
            weighted_sum += ability * strength
            total_weight += strength

    if total_weight == 0:
        return 0.0

    return round(weighted_sum / total_weight, 3)


def classify_candidate_skills(candidate_id: str) -> list[dict]:
    skill_scores = fetch_all(
        """SELECT css.*, s.name as skill_name, s.category as skill_category
           FROM candidate_skill_scores css
           JOIN skills s ON s.id = css.skill_id
           WHERE css.candidate_id = %s""",
        (candidate_id,)
    )

    if not skill_scores:
        return []

    results = []

    for ss in skill_scores:
        skill_id = str(ss["skill_id"])
        ability = float(ss["ability"]) if ss.get("ability") else 0.0
        attempts_count = ss.get("attempts_count") or 0
        confidence = float(ss["confidence"]) if ss.get("confidence") else 0.0

        direct_score = 0.0
        inferred_score = 0.0
        classification = "unclassified"

        if attempts_count > 0:
            direct_score = ability
            if ability >= MASTERY_THRESHOLD:
                classification = "verified_skill"
            else:
                classification = "verified_gap"
        else:
            inferred_score = infer_skill_from_adjacency(candidate_id, skill_id)
            if inferred_score > 0:
                if inferred_score >= MASTERY_THRESHOLD:
                    classification = "potential_skill"
                else:
                    classification = "potential_gap"

        if direct_score > 0 and inferred_score > 0:
            mastery_probability = round(direct_score * 0.7 + inferred_score * 0.3, 4)
        elif direct_score > 0:
            mastery_probability = round(direct_score, 4)
        elif inferred_score > 0:
            mastery_probability = round(inferred_score, 4)
        else:
            mastery_probability = 0.0

        if confidence >= 0.7:
            confidence_band = "high"
        elif confidence >= 0.4:
            confidence_band = "medium"
        else:
            confidence_band = "low"

        signals = fetch_all(
            "SELECT DISTINCT source FROM candidate_skill_signals WHERE candidate_id = %s AND skill_id = %s",
            (candidate_id, skill_id)
        )
        evidence_sources = [s["source"] for s in signals] if signals else []

        execute(
            """UPDATE candidate_skill_scores SET
               direct_score = %s, inferred_score = %s, mastery_probability = %s,
               classification = %s, confidence_band = %s, evidence_sources = %s
               WHERE candidate_id = %s AND skill_id = %s""",
            (direct_score, inferred_score, mastery_probability,
             classification, confidence_band, json.dumps(evidence_sources),
             candidate_id, skill_id)
        )

        results.append({
            "skill_id": skill_id,
            "skill_name": ss.get("skill_name", ""),
            "skill_category": ss.get("skill_category", ""),
            "ability": ability,
            "direct_score": direct_score,
            "inferred_score": inferred_score,
            "mastery_probability": mastery_probability,
            "classification": classification,
            "confidence": confidence,
            "confidence_band": confidence_band,
            "evidence_sources": evidence_sources,
            "attempts_count": attempts_count,
        })

    return results


def get_skill_classification_summary(candidate_id: str) -> dict:
    classified = classify_candidate_skills(candidate_id)

    counts = {}
    strongest = []
    gaps = []

    for skill in classified:
        cls = skill["classification"]
        counts[cls] = counts.get(cls, 0) + 1

        if skill["classification"] in ("verified_skill", "potential_skill"):
            strongest.append({
                "skill_name": skill["skill_name"],
                "ability": skill["ability"],
                "mastery_probability": skill["mastery_probability"],
                "classification": skill["classification"],
            })
        elif skill["classification"] in ("verified_gap", "potential_gap"):
            gaps.append({
                "skill_name": skill["skill_name"],
                "ability": skill["ability"],
                "mastery_probability": skill["mastery_probability"],
                "classification": skill["classification"],
            })

    strongest.sort(key=lambda x: x["mastery_probability"], reverse=True)
    gaps.sort(key=lambda x: x["mastery_probability"])

    return {
        "candidate_id": candidate_id,
        "total_skills": len(classified),
        "classification_counts": counts,
        "strongest_skills": strongest[:10],
        "identified_gaps": gaps[:10],
        "skills": classified,
    }
