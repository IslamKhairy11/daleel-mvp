import json
import uuid
from backend.database import fetch_all, fetch_one, execute_returning, execute


def normalize_cv_skills_to_ids(candidate_id: str, skills: list[str], source: str = "cv") -> list[dict]:
    if not skills:
        return []

    results = []
    for skill_name in skills:
        skill_name = skill_name.strip()
        if not skill_name:
            continue

        existing = fetch_one(
            "SELECT id FROM skills WHERE LOWER(name) = LOWER(%s)",
            (skill_name,)
        )

        if existing:
            skill_id = existing["id"]
        else:
            row = execute_returning(
                "INSERT INTO skills (name) VALUES (%s) ON CONFLICT (name, category) DO UPDATE SET name = EXCLUDED.name RETURNING id",
                (skill_name,)
            )
            skill_id = row["id"]

        existing_signal = fetch_one(
            "SELECT id FROM candidate_skill_signals WHERE candidate_id = %s AND skill_id = %s AND source = %s",
            (candidate_id, skill_id, source)
        )

        if not existing_signal:
            signal = execute_returning(
                """INSERT INTO candidate_skill_signals (candidate_id, skill_id, source, strength)
                   VALUES (%s, %s, %s, %s) RETURNING id, candidate_id, skill_id, source, strength""",
                (candidate_id, skill_id, source, 0.5)
            )
            results.append(dict(signal))
        else:
            results.append({"id": existing_signal["id"], "candidate_id": candidate_id, "skill_id": skill_id, "source": source})

    return results


def map_scenario_to_skills(candidate_id: str, scenario_results: list[dict]) -> list[dict]:
    results = []
    for result in scenario_results:
        skill_name = result.get("skill_name", "").strip()
        score = result.get("score", 0)
        if not skill_name:
            continue

        strength = min(max(float(score) / 100.0, 0.0), 1.0) if score else 0.0

        existing = fetch_one(
            "SELECT id FROM skills WHERE LOWER(name) = LOWER(%s)",
            (skill_name,)
        )

        if existing:
            skill_id = existing["id"]
        else:
            row = execute_returning(
                "INSERT INTO skills (name, category) VALUES (%s, %s) ON CONFLICT (name, category) DO UPDATE SET name = EXCLUDED.name RETURNING id",
                (skill_name, result.get("category"))
            )
            skill_id = row["id"]

        signal = execute_returning(
            """INSERT INTO candidate_skill_signals (candidate_id, skill_id, source, strength)
               VALUES (%s, %s, %s, %s) RETURNING id, candidate_id, skill_id, source, strength""",
            (candidate_id, skill_id, "scenario", strength)
        )
        results.append(dict(signal))

    return results


def aggregate_skill_scores(candidate_id: str) -> list[dict]:
    signals = fetch_all(
        """SELECT skill_id, source, strength FROM candidate_skill_signals
           WHERE candidate_id = %s ORDER BY skill_id""",
        (candidate_id,)
    )

    if not signals:
        return []

    source_weights = {
        "cv": 0.3,
        "scenario": 0.5,
        "assessment": 0.6,
        "self_report": 0.2,
        "peer_review": 0.4,
    }

    skill_groups: dict[str, list[tuple[float, float]]] = {}
    for sig in signals:
        sid = str(sig["skill_id"])
        weight = source_weights.get(sig["source"], 0.3)
        strength = float(sig["strength"]) if sig["strength"] else 0.0
        skill_groups.setdefault(sid, []).append((strength, weight))

    results = []
    for skill_id, entries in skill_groups.items():
        total_weight = sum(w for _, w in entries)
        if total_weight == 0:
            final_score = 0.0
        else:
            final_score = sum(s * w for s, w in entries) / total_weight

        final_score = min(max(round(final_score, 2), 0.0), 1.0)

        row = execute_returning(
            """INSERT INTO candidate_skill_profiles (candidate_id, skill_id, final_score, updated_at)
               VALUES (%s, %s, %s, NOW())
               ON CONFLICT (candidate_id, skill_id) DO UPDATE SET
               final_score = EXCLUDED.final_score, updated_at = NOW()
               RETURNING id, candidate_id, skill_id, final_score""",
            (candidate_id, skill_id, final_score)
        )
        results.append(dict(row))

    return results


def compute_role_fit_score(candidate_id: str, role_id: str) -> dict:
    aggregate_skill_scores(candidate_id)

    role_skills = fetch_all(
        """SELECT rs.skill_id, rs.weight, s.name as skill_name, s.category
           FROM role_skills rs
           JOIN skills s ON s.id = rs.skill_id
           WHERE rs.role_id = %s""",
        (role_id,)
    )

    if not role_skills:
        return {
            "role_id": role_id,
            "candidate_id": candidate_id,
            "role_fit_score": 0.0,
            "breakdown": [],
            "missing_skills": [],
            "strong_skills": [],
        }

    candidate_profiles = fetch_all(
        """SELECT csp.skill_id, csp.final_score, s.name as skill_name
           FROM candidate_skill_profiles csp
           JOIN skills s ON s.id = csp.skill_id
           WHERE csp.candidate_id = %s""",
        (candidate_id,)
    )

    profile_map = {str(p["skill_id"]): p for p in candidate_profiles}

    total_weight = sum(rs["weight"] for rs in role_skills)
    if total_weight == 0:
        total_weight = 1

    weighted_score = 0.0
    breakdown = []
    missing_skills = []
    strong_skills = []

    for rs in role_skills:
        skill_id = str(rs["skill_id"])
        weight = rs["weight"]
        skill_name = rs["skill_name"]
        category = rs.get("category", "")

        profile = profile_map.get(skill_id)
        candidate_score = float(profile["final_score"]) if profile else 0.0

        contribution = candidate_score * weight
        weighted_score += contribution

        entry = {
            "skill_name": skill_name,
            "skill_id": skill_id,
            "category": category,
            "weight": weight,
            "candidate_score": candidate_score,
            "weighted_contribution": round(contribution / total_weight * 100, 1),
        }
        breakdown.append(entry)

        if candidate_score == 0:
            missing_skills.append(skill_name)
        elif candidate_score >= 0.7:
            strong_skills.append(skill_name)

    role_fit_score = round((weighted_score / total_weight) * 100, 1)
    role_fit_score = min(max(role_fit_score, 0.0), 100.0)

    return {
        "role_id": role_id,
        "candidate_id": candidate_id,
        "role_fit_score": role_fit_score,
        "breakdown": breakdown,
        "missing_skills": missing_skills,
        "strong_skills": strong_skills,
    }
