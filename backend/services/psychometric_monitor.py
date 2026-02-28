import math
import json
from backend.database import fetch_all, fetch_one, execute_returning, execute


EXPECTED_P_MAP = {1: 0.9, 2: 0.75, 3: 0.5, 4: 0.3, 5: 0.15}


def _point_biserial(binary_values, continuous_values):
    n = len(binary_values)
    if n < 5:
        return 0.0

    n1 = sum(binary_values)
    n0 = n - n1
    if n1 == 0 or n0 == 0:
        return 0.0

    mean1 = sum(c for b, c in zip(binary_values, continuous_values) if b == 1) / n1
    mean0 = sum(c for b, c in zip(binary_values, continuous_values) if b == 0) / n0

    overall_mean = sum(continuous_values) / n
    std_dev = math.sqrt(sum((x - overall_mean) ** 2 for x in continuous_values) / n)
    if std_dev == 0:
        return 0.0

    rpb = ((mean1 - mean0) / std_dev) * math.sqrt((n1 * n0) / (n * n))
    return round(rpb, 4)


def compute_item_analytics(role_id: str) -> list[dict]:
    questions = fetch_all(
        "SELECT * FROM role_questions WHERE role_id = %s AND times_served > 0",
        (role_id,),
    )
    if not questions:
        return []

    total_served_in_role = sum(q["times_served"] for q in questions)
    if total_served_in_role == 0:
        total_served_in_role = 1

    results = []
    for q in questions:
        qid = q["id"]
        times_served = q["times_served"]
        times_correct = q["times_correct"]

        p_value = times_correct / times_served

        initial_diff = q.get("initial_difficulty", 3)
        expected_p = EXPECTED_P_MAP.get(initial_diff, 0.5)
        difficulty_drift = round(p_value - expected_p, 4)

        responses = fetch_all(
            """SELECT ar.is_correct, aa.total_score
               FROM attempt_responses ar
               JOIN assessment_attempts aa ON aa.id = ar.attempt_id
               WHERE ar.question_id = %s""",
            (qid,),
        )

        binary_vals = [1 if r["is_correct"] else 0 for r in responses]
        continuous_vals = [float(r["total_score"] or 0) for r in responses]
        discrimination_index = _point_biserial(binary_vals, continuous_vals)

        exposure_rate = round(times_served / total_served_in_role, 4)

        bias_flags = {}

        execute(
            """INSERT INTO psychometric_monitoring
               (question_id, difficulty_drift, discrimination_index, exposure_rate, bias_flags, sample_size, computed_at)
               VALUES (%s, %s, %s, %s, %s, %s, NOW())
               ON CONFLICT (question_id) DO UPDATE SET
                 difficulty_drift = EXCLUDED.difficulty_drift,
                 discrimination_index = EXCLUDED.discrimination_index,
                 exposure_rate = EXCLUDED.exposure_rate,
                 bias_flags = EXCLUDED.bias_flags,
                 sample_size = EXCLUDED.sample_size,
                 computed_at = NOW()""",
            (qid, difficulty_drift, discrimination_index, exposure_rate, json.dumps(bias_flags), len(responses)),
        )

        results.append({
            "question_id": str(qid),
            "p_value": round(p_value, 4),
            "difficulty_drift": difficulty_drift,
            "discrimination_index": discrimination_index,
            "exposure_rate": exposure_rate,
            "bias_flags": bias_flags,
            "sample_size": len(responses),
        })

    return results


def compute_assessment_reliability(role_id: str) -> dict:
    attempts = fetch_all(
        "SELECT id FROM assessment_attempts WHERE role_id = %s AND status = 'completed'",
        (role_id,),
    )
    n_attempts = len(attempts)
    if n_attempts < 2:
        return {"reliability_coefficient": 0.0, "sample_size": n_attempts, "item_count": 0}

    attempt_ids = [a["id"] for a in attempts]
    placeholders = ",".join(["%s"] * len(attempt_ids))

    responses = fetch_all(
        f"""SELECT attempt_id, question_id, score
            FROM attempt_responses
            WHERE attempt_id IN ({placeholders})
            ORDER BY attempt_id, question_id""",
        tuple(attempt_ids),
    )

    question_ids = sorted(set(r["question_id"] for r in responses))
    k = len(question_ids)
    if k < 2:
        return {"reliability_coefficient": 0.0, "sample_size": n_attempts, "item_count": k}

    scores_matrix = {}
    for r in responses:
        aid = r["attempt_id"]
        qid = r["question_id"]
        if aid not in scores_matrix:
            scores_matrix[aid] = {}
        scores_matrix[aid][qid] = float(r["score"] or 0)

    item_scores = {qid: [] for qid in question_ids}
    total_scores = []
    for aid in attempt_ids:
        row = scores_matrix.get(aid, {})
        total = 0.0
        for qid in question_ids:
            s = row.get(qid, 0.0)
            item_scores[qid].append(s)
            total += s
        total_scores.append(total)

    def variance(vals):
        if len(vals) < 2:
            return 0.0
        m = sum(vals) / len(vals)
        return sum((x - m) ** 2 for x in vals) / len(vals)

    item_variances = [variance(item_scores[qid]) for qid in question_ids]
    total_variance = variance(total_scores)

    if total_variance == 0:
        alpha = 0.0
    else:
        alpha = (k / (k - 1)) * (1 - sum(item_variances) / total_variance)
        alpha = round(alpha, 4)

    return {"reliability_coefficient": alpha, "sample_size": n_attempts, "item_count": k}


def get_flagged_questions(role_id: str) -> list[dict]:
    rows = fetch_all(
        """SELECT pm.*, rq.question_text, rq.type, rq.initial_difficulty, rq.skill_id
           FROM psychometric_monitoring pm
           JOIN role_questions rq ON rq.id = pm.question_id
           WHERE rq.role_id = %s""",
        (role_id,),
    )

    flagged = []
    for row in rows:
        reasons = []
        disc = float(row.get("discrimination_index", 0))
        drift = float(row.get("difficulty_drift", 0))
        exposure = float(row.get("exposure_rate", 0))

        if disc < 0.15:
            reasons.append("poor_discriminator")
        if abs(drift) > 0.25:
            reasons.append("needs_recalibration")
        if exposure > 0.3:
            reasons.append("overexposed")

        if reasons:
            flagged.append({
                "question_id": str(row["question_id"]),
                "question_text": row.get("question_text", ""),
                "type": row.get("type", ""),
                "skill_id": str(row.get("skill_id", "")),
                "discrimination_index": disc,
                "difficulty_drift": drift,
                "exposure_rate": exposure,
                "flags": reasons,
            })

    return flagged
