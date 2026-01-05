"""
Feature Flags Configuration
Controls AI layer behavior at runtime
"""
import os
import json
from pathlib import Path
from dataclasses import dataclass, field, asdict
from typing import Dict, Any, Optional

CONFIG_FILE = Path("ai_layer/feature_flags.json")

DEFAULT_FLAGS = {
    "embeddings_enabled": True,
    "culture_matching_enabled": True,
    "llm_explanations_enabled": False,
    "faiss_enabled": True,
    "audit_logging_enabled": True,
    "deterministic_scoring_only": True,
    "cache_enabled": True,
    "cache_ttl_seconds": 3600,
}

DEFAULT_WEIGHTS = {
    "skills": 0.40,
    "experience": 0.30,
    "culture": 0.20,
    "constraints": 0.10,
}

@dataclass
class FeatureFlags:
    embeddings_enabled: bool = True
    culture_matching_enabled: bool = True
    llm_explanations_enabled: bool = False
    faiss_enabled: bool = True
    audit_logging_enabled: bool = True
    deterministic_scoring_only: bool = True
    cache_enabled: bool = True
    cache_ttl_seconds: int = 3600
    
    @classmethod
    def load(cls) -> "FeatureFlags":
        if CONFIG_FILE.exists():
            try:
                with open(CONFIG_FILE, "r") as f:
                    data = json.load(f)
                    flags_data = data.get("flags", {})
                    return cls(**{k: flags_data.get(k, v) for k, v in DEFAULT_FLAGS.items()})
            except Exception as e:
                print(f"[Config] Error loading config: {e}, using defaults")
        return cls()
    
    def save(self):
        CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
        config_data = {
            "flags": asdict(self),
            "weights": get_weights(),
        }
        with open(CONFIG_FILE, "w") as f:
            json.dump(config_data, f, indent=2)
        print(f"[Config] Saved feature flags to {CONFIG_FILE}")
    
    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def get_weights() -> Dict[str, float]:
    if CONFIG_FILE.exists():
        try:
            with open(CONFIG_FILE, "r") as f:
                data = json.load(f)
                return data.get("weights", DEFAULT_WEIGHTS)
        except:
            pass
    return DEFAULT_WEIGHTS


def set_weights(weights: Dict[str, float]) -> bool:
    total = sum(weights.values())
    if abs(total - 1.0) > 0.01:
        print(f"[Config] Weights must sum to 1.0, got {total}")
        return False
    
    flags = FeatureFlags.load()
    CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
    
    config_data = {
        "flags": flags.to_dict(),
        "weights": weights,
    }
    with open(CONFIG_FILE, "w") as f:
        json.dump(config_data, f, indent=2)
    return True


_flags: Optional[FeatureFlags] = None

def get_flags() -> FeatureFlags:
    global _flags
    if _flags is None:
        _flags = FeatureFlags.load()
    return _flags

def reload_flags():
    global _flags
    _flags = FeatureFlags.load()
    return _flags
