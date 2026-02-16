import math
from backend.database import fetch_all, fetch_one


def prob_2pl(theta: float, a: float, b: float, c: float = 0.0) -> float:
    exponent = a * (theta - b)
    exponent = max(min(exponent, 10), -10)
    return c + (1 - c) / (1 + math.exp(-exponent))


def item_information(theta: float, a: float, b: float, c: float = 0.0) -> float:
    p = prob_2pl(theta, a, b, c)
    q = 1 - p
    if p <= c or q <= 0.001:
        return 0.0
    numerator = a**2 * (p - c)**2 * q
    denominator = (1 - c)**2 * p
    if denominator <= 0.001:
        return 0.0
    return numerator / denominator


def estimate_theta_mle(responses: list[dict], prior_theta: float = 0.0) -> tuple[float, float]:
    if not responses:
        return prior_theta, 1.0

    theta = prior_theta
    for _ in range(30):
        numerator = 0.0
        denominator = 0.0
        for r in responses:
            a = r["discrimination"]
            b = r["difficulty"]
            c = r.get("guessing", 0.25)
            p = prob_2pl(theta, a, b, c)
            q = 1 - p
            u = 1.0 if r["is_correct"] else 0.0

            if p > 0.001 and q > 0.001:
                w = (p - c) / (1 - c) if (1 - c) > 0.001 else p
                numerator += a * w * (u - p) / p
                denominator += a**2 * w**2 * q / p

        denominator += 0.1

        if abs(denominator) < 0.001:
            break

        delta = numerator / denominator
        theta += delta

        theta = max(min(theta, 4.0), -4.0)

        if abs(delta) < 0.001:
            break

    info_sum = sum(
        item_information(theta, r["discrimination"], r["difficulty"], r.get("guessing", 0.25))
        for r in responses
    )
    se = 1.0 / math.sqrt(max(info_sum, 0.01))

    return round(theta, 3), round(se, 3)


def select_next_item(theta: float, answered_ids: list[str], session_job_id: str | None = None, candidate_id: str | None = None) -> dict | None:
    if candidate_id:
        available = fetch_all(
            """SELECT * FROM assessment_questions
               WHERE is_active = true
               AND candidate_id = %s
               AND id NOT IN (SELECT unnest(%s::uuid[]))
               ORDER BY created_at""",
            (candidate_id, answered_ids if answered_ids else [])
        )
    elif session_job_id:
        available = fetch_all(
            """SELECT * FROM assessment_questions
               WHERE is_active = true
               AND (job_posting_id = %s OR job_posting_id IS NULL)
               AND candidate_id IS NULL
               AND id NOT IN (SELECT unnest(%s::uuid[]))
               ORDER BY created_at""",
            (session_job_id, answered_ids if answered_ids else [])
        )
    else:
        if answered_ids:
            placeholders = ",".join(["%s"] * len(answered_ids))
            available = fetch_all(
                f"""SELECT * FROM assessment_questions
                   WHERE is_active = true
                   AND candidate_id IS NULL
                   AND id NOT IN ({placeholders})
                   ORDER BY created_at""",
                tuple(answered_ids)
            )
        else:
            available = fetch_all(
                """SELECT * FROM assessment_questions
                   WHERE is_active = true
                   AND candidate_id IS NULL
                   ORDER BY created_at"""
            )

    if not available:
        return None

    best_item = None
    best_info = -1.0
    for item in available:
        info = item_information(
            theta,
            item["discrimination"],
            item["difficulty"],
            item.get("guessing", 0.25)
        )
        if info > best_info:
            best_info = info
            best_item = item

    return best_item


def should_stop(questions_answered: int, se: float, max_questions: int = 20) -> bool:
    if questions_answered >= max_questions:
        return True
    if questions_answered >= 5 and se <= 0.3:
        return True
    return False


def theta_to_score(theta: float) -> float:
    score = 50 + theta * 15
    return max(0, min(100, round(score, 1)))
