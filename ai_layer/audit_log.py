"""
Audit Logging Module
Structured JSON logging for all AI matching operations
"""
import os
import json
import datetime
from pathlib import Path
from typing import Dict, Any, Optional, List
from dataclasses import dataclass, asdict
import threading

AUDIT_LOG_DIR = Path("ai_layer/logs")
AUDIT_LOG_FILE = AUDIT_LOG_DIR / "audit.jsonl"
MAX_LOG_SIZE_MB = 50
MODEL_VERSION = "1.0.0"
EMBEDDING_MODEL = "all-MiniLM-L6-v2"

_lock = threading.Lock()

@dataclass
class AuditLogEntry:
    timestamp: str
    event_type: str
    talent_id: Optional[str] = None
    job_id: Optional[str] = None
    weights: Optional[Dict[str, float]] = None
    component_scores: Optional[Dict[str, float]] = None
    total_score: Optional[float] = None
    model_version: str = MODEL_VERSION
    embedding_model: str = EMBEDDING_MODEL
    flags_used: Optional[Dict[str, Any]] = None
    duration_ms: Optional[float] = None
    error: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None
    
    def to_dict(self) -> Dict[str, Any]:
        return {k: v for k, v in asdict(self).items() if v is not None}


def _rotate_log_if_needed():
    if not AUDIT_LOG_FILE.exists():
        return
    
    size_mb = AUDIT_LOG_FILE.stat().st_size / (1024 * 1024)
    if size_mb > MAX_LOG_SIZE_MB:
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        archive_file = AUDIT_LOG_DIR / f"audit_{timestamp}.jsonl"
        AUDIT_LOG_FILE.rename(archive_file)
        print(f"[AuditLog] Rotated log file to {archive_file}")


def log_match_event(
    talent_id: str,
    job_id: str,
    weights: Dict[str, float],
    component_scores: Dict[str, float],
    total_score: float,
    duration_ms: float,
    flags_used: Optional[Dict[str, Any]] = None,
    metadata: Optional[Dict[str, Any]] = None,
):
    entry = AuditLogEntry(
        timestamp=datetime.datetime.utcnow().isoformat() + "Z",
        event_type="match",
        talent_id=talent_id,
        job_id=job_id,
        weights=weights,
        component_scores=component_scores,
        total_score=total_score,
        duration_ms=duration_ms,
        flags_used=flags_used,
        metadata=metadata,
    )
    _write_entry(entry)


def log_index_event(
    event_type: str,
    index_name: str,
    count: int,
    duration_ms: float,
    metadata: Optional[Dict[str, Any]] = None,
):
    entry = AuditLogEntry(
        timestamp=datetime.datetime.utcnow().isoformat() + "Z",
        event_type=event_type,
        duration_ms=duration_ms,
        metadata={
            "index_name": index_name,
            "count": count,
            **(metadata or {}),
        },
    )
    _write_entry(entry)


def log_error(
    event_type: str,
    error: str,
    metadata: Optional[Dict[str, Any]] = None,
):
    entry = AuditLogEntry(
        timestamp=datetime.datetime.utcnow().isoformat() + "Z",
        event_type=f"error_{event_type}",
        error=error,
        metadata=metadata,
    )
    _write_entry(entry)


def log_faiss_rebuild(
    index_name: str,
    records_count: int,
    duration_ms: float,
    success: bool,
    error: Optional[str] = None,
):
    entry = AuditLogEntry(
        timestamp=datetime.datetime.utcnow().isoformat() + "Z",
        event_type="faiss_rebuild",
        duration_ms=duration_ms,
        error=error,
        metadata={
            "index_name": index_name,
            "records_count": records_count,
            "success": success,
        },
    )
    _write_entry(entry)


def _write_entry(entry: AuditLogEntry):
    with _lock:
        try:
            AUDIT_LOG_DIR.mkdir(parents=True, exist_ok=True)
            _rotate_log_if_needed()
            
            with open(AUDIT_LOG_FILE, "a") as f:
                f.write(json.dumps(entry.to_dict()) + "\n")
        except Exception as e:
            print(f"[AuditLog] Error writing log: {e}")


def get_recent_logs(limit: int = 100) -> List[Dict[str, Any]]:
    if not AUDIT_LOG_FILE.exists():
        return []
    
    logs = []
    try:
        with open(AUDIT_LOG_FILE, "r") as f:
            for line in f:
                if line.strip():
                    logs.append(json.loads(line))
    except Exception as e:
        print(f"[AuditLog] Error reading logs: {e}")
    
    return logs[-limit:]


def get_match_stats(hours: int = 24) -> Dict[str, Any]:
    logs = get_recent_logs(10000)
    cutoff = datetime.datetime.utcnow() - datetime.timedelta(hours=hours)
    
    match_logs = [
        log for log in logs
        if log.get("event_type") == "match"
        and datetime.datetime.fromisoformat(log["timestamp"].replace("Z", "")) > cutoff
    ]
    
    if not match_logs:
        return {"total_matches": 0, "avg_score": 0, "avg_duration_ms": 0}
    
    scores = [log.get("total_score", 0) for log in match_logs]
    durations = [log.get("duration_ms", 0) for log in match_logs]
    
    return {
        "total_matches": len(match_logs),
        "avg_score": sum(scores) / len(scores) if scores else 0,
        "avg_duration_ms": sum(durations) / len(durations) if durations else 0,
        "min_score": min(scores) if scores else 0,
        "max_score": max(scores) if scores else 0,
    }
