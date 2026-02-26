import re
import math
import logging

logger = logging.getLogger(__name__)

TOLERANCE = 0.02


def extract_numeric(answer: str) -> float | None:
    if answer is None:
        return None
    cleaned = str(answer).strip()
    cleaned = cleaned.replace(",", "")
    cleaned = re.sub(r"[^\d.\-eE+/]", "", cleaned)
    if not cleaned:
        return None
    try:
        if "/" in cleaned:
            parts = cleaned.split("/")
            if len(parts) == 2:
                num = float(parts[0])
                den = float(parts[1])
                if den == 0:
                    return None
                return num / den
        return float(cleaned)
    except (ValueError, OverflowError):
        return None


def score_numerical(candidate_answer: str, expected_answer: str, tolerance: float = TOLERANCE) -> dict:
    candidate_val = extract_numeric(candidate_answer)
    expected_val = extract_numeric(expected_answer)

    if expected_val is None:
        return {"score": 0.0, "is_correct": False, "reason": "Invalid expected answer format"}
    if candidate_val is None:
        return {"score": 0.0, "is_correct": False, "reason": "Could not parse numeric value from answer"}

    if expected_val == 0:
        abs_diff = abs(candidate_val - expected_val)
        is_correct = abs_diff <= tolerance
    else:
        relative_error = abs(candidate_val - expected_val) / abs(expected_val)
        is_correct = relative_error <= tolerance

    if is_correct:
        return {"score": 1.0, "is_correct": True, "reason": "Correct", "candidate_value": candidate_val, "expected_value": expected_val}

    if expected_val != 0:
        rel_err = abs(candidate_val - expected_val) / abs(expected_val)
        if rel_err <= 0.05:
            partial = max(0.0, 1.0 - (rel_err / 0.05) * 0.5)
            return {"score": round(partial, 2), "is_correct": False, "reason": "Close approximation", "candidate_value": candidate_val, "expected_value": expected_val}
        if rel_err <= 0.15:
            return {"score": 0.25, "is_correct": False, "reason": "Order of magnitude correct", "candidate_value": candidate_val, "expected_value": expected_val}

    return {"score": 0.0, "is_correct": False, "reason": "Incorrect", "candidate_value": candidate_val, "expected_value": expected_val}


def score_mcq(selected_index: int, correct_index: int) -> dict:
    is_correct = selected_index == correct_index
    return {"score": 1.0 if is_correct else 0.0, "is_correct": is_correct, "reason": "Correct" if is_correct else "Incorrect"}
