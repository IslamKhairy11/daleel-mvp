import json
import math
from backend.database import fetch_all, fetch_one, execute

P_L0 = 0.3
P_T = 0.1
P_G = 0.2
P_S = 0.1


def update_mastery(prior_mastery: float, is_correct: bool, p_t=P_T, p_g=P_G, p_s=P_S) -> float:
    if is_correct:
        numerator = prior_mastery * (1 - p_s)
        denominator = prior_mastery * (1 - p_s) + (1 - prior_mastery) * p_g
    else:
        numerator = prior_mastery * p_s
        denominator = prior_mastery * p_s + (1 - prior_mastery) * (1 - p_g)

    if denominator <= 0:
        p_l_given_obs = prior_mastery
    else:
        p_l_given_obs = numerator / denominator

    p_l_new = p_l_given_obs + (1 - p_l_given_obs) * p_t

    return max(0.01, min(0.99, p_l_new))


def trace_candidate_mastery(candidate_id: str, skill_id: str) -> dict:
    responses = fetch_all(
        """SELECT ar.is_correct, ar.created_at
           FROM attempt_responses ar
           JOIN role_questions rq ON ar.question_id = rq.id
           JOIN assessment_attempts aa ON ar.attempt_id = aa.id
           WHERE aa.candidate_id = %s AND rq.skill_id = %s
           ORDER BY ar.created_at ASC""",
        (candidate_id, skill_id)
    )

    p = P_L0
    mastery_history = []

    for i, r in enumerate(responses):
        is_correct = bool(r["is_correct"])
        p = update_mastery(p, is_correct)
        mastery_history.append({
            "step": i + 1,
            "mastery": round(p, 4),
            "is_correct": is_correct
        })

    existing = fetch_one(
        """SELECT id FROM candidate_skill_scores
           WHERE candidate_id = %s AND skill_id = %s""",
        (candidate_id, skill_id)
    )

    if existing:
        execute(
            """UPDATE candidate_skill_scores
               SET mastery_probability = %s,
                   mastery_history = %s,
                   last_update = NOW()
               WHERE candidate_id = %s AND skill_id = %s""",
            (round(p, 4), json.dumps(mastery_history), candidate_id, skill_id)
        )
    else:
        execute(
            """INSERT INTO candidate_skill_scores
               (candidate_id, skill_id, mastery_probability, mastery_history, last_update)
               VALUES (%s, %s, %s, %s, NOW())""",
            (candidate_id, skill_id, round(p, 4), json.dumps(mastery_history))
        )

    return {
        "skill_id": skill_id,
        "final_mastery": round(p, 4),
        "history": mastery_history,
        "steps": len(mastery_history)
    }


def infer_adjacent_skills(candidate_id: str, skill_id: str) -> list[dict]:
    mastery_row = fetch_one(
        """SELECT mastery_probability FROM candidate_skill_scores
           WHERE candidate_id = %s AND skill_id = %s""",
        (candidate_id, skill_id)
    )
    prerequisite_mastery = float(mastery_row["mastery_probability"]) if mastery_row else P_L0

    inferred = []

    dependents = fetch_all(
        """SELECT sd.skill_id AS dependent_skill_id,
                  sd.relationship_strength,
                  sd.relationship_type,
                  s.name AS skill_name
           FROM skill_dependencies sd
           JOIN skills s ON sd.skill_id = s.id
           WHERE sd.prerequisite_skill_id = %s""",
        (skill_id,)
    )

    for dep in dependents:
        inferred_mastery = round(prerequisite_mastery * float(dep["relationship_strength"]), 4)
        inferred.append({
            "skill_id": str(dep["dependent_skill_id"]),
            "skill_name": dep["skill_name"],
            "inferred_mastery": inferred_mastery,
            "relationship": dep["relationship_type"]
        })

    prerequisites = fetch_all(
        """SELECT sd.prerequisite_skill_id,
                  sd.relationship_strength,
                  sd.relationship_type,
                  s.name AS skill_name
           FROM skill_dependencies sd
           JOIN skills s ON sd.prerequisite_skill_id = s.id
           WHERE sd.skill_id = %s""",
        (skill_id,)
    )

    for prereq in prerequisites:
        prereq_score = fetch_one(
            """SELECT mastery_probability FROM candidate_skill_scores
               WHERE candidate_id = %s AND skill_id = %s""",
            (candidate_id, prereq["prerequisite_skill_id"])
        )
        if prereq_score:
            prereq_mastery = float(prereq_score["mastery_probability"])
        else:
            prereq_mastery = P_L0

        inferred_mastery = round(prereq_mastery * float(prereq["relationship_strength"]), 4)
        inferred.append({
            "skill_id": str(prereq["prerequisite_skill_id"]),
            "skill_name": prereq["skill_name"],
            "inferred_mastery": inferred_mastery,
            "relationship": prereq["relationship_type"]
        })

    return inferred


def trace_all_skills(candidate_id: str) -> list[dict]:
    assessed_skills = fetch_all(
        """SELECT DISTINCT rq.skill_id
           FROM attempt_responses ar
           JOIN role_questions rq ON ar.question_id = rq.id
           JOIN assessment_attempts aa ON ar.attempt_id = aa.id
           WHERE aa.candidate_id = %s AND rq.skill_id IS NOT NULL""",
        (candidate_id,)
    )

    results = []
    traced_skill_ids = set()

    for row in assessed_skills:
        sid = str(row["skill_id"])
        traced_skill_ids.add(sid)
        trace_result = trace_candidate_mastery(candidate_id, sid)
        results.append(trace_result)

    all_inferred = []
    for row in assessed_skills:
        sid = str(row["skill_id"])
        inferred = infer_adjacent_skills(candidate_id, sid)
        for inf in inferred:
            if inf["skill_id"] not in traced_skill_ids:
                all_inferred.append(inf)

    seen_inferred = {}
    for inf in all_inferred:
        sid = inf["skill_id"]
        if sid not in seen_inferred or inf["inferred_mastery"] > seen_inferred[sid]["inferred_mastery"]:
            seen_inferred[sid] = inf

    for sid, inf in seen_inferred.items():
        existing = fetch_one(
            """SELECT id FROM candidate_skill_scores
               WHERE candidate_id = %s AND skill_id = %s""",
            (candidate_id, sid)
        )
        if existing:
            execute(
                """UPDATE candidate_skill_scores
                   SET inferred_score = %s, last_update = NOW()
                   WHERE candidate_id = %s AND skill_id = %s""",
                (inf["inferred_mastery"], candidate_id, sid)
            )
        else:
            execute(
                """INSERT INTO candidate_skill_scores
                   (candidate_id, skill_id, inferred_score, last_update)
                   VALUES (%s, %s, %s, NOW())""",
                (candidate_id, sid, inf["inferred_mastery"])
            )

        results.append({
            "skill_id": sid,
            "skill_name": inf["skill_name"],
            "final_mastery": inf["inferred_mastery"],
            "inferred": True,
            "relationship": inf["relationship"],
            "history": [],
            "steps": 0
        })

    return results
