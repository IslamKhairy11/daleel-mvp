"""
Cultural Assessment Vector Normalization
Converts cultural survey answers to normalized numeric vectors for cosine similarity
"""
import numpy as np
from typing import Dict, List, Optional, Tuple, Any
from dataclasses import dataclass

WORK_STYLE_MAP = {
    "independent": [1.0, 0.0, 0.5, 0.3],
    "collaborative": [0.0, 1.0, 0.5, 0.7],
    "balanced": [0.5, 0.5, 0.5, 0.5],
    "structured": [0.3, 0.4, 1.0, 0.2],
    "flexible": [0.7, 0.6, 0.0, 0.8],
    "remote": [1.0, 0.3, 0.4, 0.9],
    "hybrid": [0.6, 0.6, 0.5, 0.7],
    "onsite": [0.2, 0.8, 0.6, 0.3],
}

VALUES_MAP = {
    "innovation": [1.0, 0.2, 0.3, 0.8],
    "stability": [0.1, 1.0, 0.8, 0.2],
    "growth": [0.8, 0.4, 0.3, 0.9],
    "work_life_balance": [0.5, 0.7, 0.6, 0.8],
    "teamwork": [0.3, 0.8, 0.5, 0.6],
    "autonomy": [0.9, 0.2, 0.4, 0.7],
    "quality": [0.4, 0.9, 0.9, 0.3],
    "speed": [0.7, 0.3, 0.2, 0.6],
    "learning": [0.9, 0.5, 0.4, 0.8],
    "leadership": [0.7, 0.6, 0.5, 0.7],
    "creativity": [1.0, 0.3, 0.2, 0.9],
    "precision": [0.2, 0.9, 1.0, 0.2],
}

ARCHETYPE_MAP = {
    "pioneer": [1.0, 0.1, 0.2, 0.9, 0.8, 0.3],
    "builder": [0.7, 0.6, 0.8, 0.5, 0.7, 0.7],
    "guardian": [0.1, 1.0, 0.9, 0.2, 0.3, 0.4],
    "connector": [0.4, 0.5, 0.4, 0.6, 0.9, 0.8],
    "expert": [0.5, 0.8, 0.7, 0.4, 0.4, 0.6],
    "catalyst": [0.9, 0.3, 0.3, 0.8, 0.7, 0.5],
    "mentor": [0.3, 0.6, 0.6, 0.5, 0.8, 0.9],
    "strategist": [0.6, 0.7, 0.5, 0.7, 0.6, 0.5],
}

AEC_ROLE_PROFILES = {
    "bim_manager": {
        "work_style": "balanced",
        "values": ["quality", "teamwork", "innovation"],
        "archetype": "builder",
    },
    "structural_engineer": {
        "work_style": "structured",
        "values": ["precision", "quality", "stability"],
        "archetype": "expert",
    },
    "mep_engineer": {
        "work_style": "collaborative",
        "values": ["teamwork", "quality", "precision"],
        "archetype": "builder",
    },
    "architect": {
        "work_style": "balanced",
        "values": ["creativity", "innovation", "quality"],
        "archetype": "pioneer",
    },
    "project_manager": {
        "work_style": "collaborative",
        "values": ["leadership", "teamwork", "speed"],
        "archetype": "connector",
    },
    "revit_specialist": {
        "work_style": "structured",
        "values": ["precision", "quality", "learning"],
        "archetype": "expert",
    },
}


def normalize_vector(vec: np.ndarray) -> np.ndarray:
    norm = np.linalg.norm(vec)
    if norm < 1e-9:
        return vec
    return vec / norm


def encode_work_style(style: str) -> np.ndarray:
    style_lower = style.lower().strip()
    if style_lower in WORK_STYLE_MAP:
        return np.array(WORK_STYLE_MAP[style_lower], dtype=np.float32)
    
    for key, vec in WORK_STYLE_MAP.items():
        if key in style_lower or style_lower in key:
            return np.array(vec, dtype=np.float32)
    
    return np.array([0.5, 0.5, 0.5, 0.5], dtype=np.float32)


def encode_values(values: List[str]) -> np.ndarray:
    if not values:
        return np.array([0.5, 0.5, 0.5, 0.5], dtype=np.float32)
    
    vectors = []
    for value in values:
        value_lower = value.lower().strip().replace(" ", "_")
        if value_lower in VALUES_MAP:
            vectors.append(np.array(VALUES_MAP[value_lower], dtype=np.float32))
        else:
            for key, vec in VALUES_MAP.items():
                if key in value_lower or value_lower in key:
                    vectors.append(np.array(vec, dtype=np.float32))
                    break
    
    if not vectors:
        return np.array([0.5, 0.5, 0.5, 0.5], dtype=np.float32)
    
    return np.mean(vectors, axis=0)


def encode_archetype(archetype: str) -> np.ndarray:
    archetype_lower = archetype.lower().strip()
    if archetype_lower in ARCHETYPE_MAP:
        return np.array(ARCHETYPE_MAP[archetype_lower], dtype=np.float32)
    
    for key, vec in ARCHETYPE_MAP.items():
        if key in archetype_lower or archetype_lower in key:
            return np.array(vec, dtype=np.float32)
    
    return np.array([0.5, 0.5, 0.5, 0.5, 0.5, 0.5], dtype=np.float32)


def encode_cultural_profile(
    work_style: str = "",
    values: List[str] = None,
    archetype: str = "",
) -> np.ndarray:
    work_vec = encode_work_style(work_style) if work_style else np.zeros(4)
    values_vec = encode_values(values or [])
    archetype_vec = encode_archetype(archetype) if archetype else np.zeros(6)
    
    combined = np.concatenate([work_vec, values_vec, archetype_vec])
    return normalize_vector(combined)


def compute_cultural_similarity(
    profile1: Dict[str, Any],
    profile2: Dict[str, Any],
) -> float:
    vec1 = encode_cultural_profile(
        work_style=profile1.get("work_style", ""),
        values=profile1.get("values", []),
        archetype=profile1.get("archetype", ""),
    )
    
    vec2 = encode_cultural_profile(
        work_style=profile2.get("work_style", ""),
        values=profile2.get("values", []),
        archetype=profile2.get("archetype", ""),
    )
    
    dot_product = np.dot(vec1, vec2)
    return float(np.clip(dot_product, 0.0, 1.0))


def get_role_cultural_profile(role: str) -> Optional[Dict[str, Any]]:
    role_key = role.lower().strip().replace(" ", "_")
    return AEC_ROLE_PROFILES.get(role_key)


def compute_role_fit(
    talent_culture: Dict[str, Any],
    target_role: str,
) -> Tuple[float, List[str]]:
    role_profile = get_role_cultural_profile(target_role)
    if not role_profile:
        return 0.5, ["Role profile not found, using neutral score"]
    
    similarity = compute_cultural_similarity(talent_culture, role_profile)
    
    insights = []
    if similarity >= 0.8:
        insights.append(f"Excellent cultural fit for {target_role} role")
    elif similarity >= 0.6:
        insights.append(f"Good cultural alignment with {target_role} role")
    elif similarity >= 0.4:
        insights.append(f"Moderate cultural fit for {target_role} role")
    else:
        insights.append(f"Cultural profile differs from typical {target_role}")
    
    if talent_culture.get("archetype") == role_profile.get("archetype"):
        insights.append(f"Matching archetype: {talent_culture.get('archetype')}")
    
    shared_values = set(v.lower() for v in talent_culture.get("values", [])) & \
                    set(v.lower() for v in role_profile.get("values", []))
    if shared_values:
        insights.append(f"Shared values: {', '.join(list(shared_values)[:2])}")
    
    return similarity, insights
