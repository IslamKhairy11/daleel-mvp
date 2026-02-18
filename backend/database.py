import os
import psycopg2
import psycopg2.extras
from contextlib import contextmanager
from urllib.parse import urlparse, quote_plus

psycopg2.extras.register_uuid()

def _parse_connection_string():
    cs = os.environ.get("SUPABASE_CONNECTION_STRING", "")
    password = os.environ.get("SUPABASE_DB_PASSWORD", "")
    if password and "@" in password:
        encoded_pw = quote_plus(password)
        parts = cs.split("://", 1)
        if len(parts) == 2:
            after = parts[1]
            user_end = after.find(":")
            if user_end >= 0:
                user = after[:user_end]
                rest_after_pw = after.split("@")
                host_part = rest_after_pw[-1]
                cs = f"{parts[0]}://{user}:{encoded_pw}@{host_part}"
    return cs

_DB_URL = _parse_connection_string()

@contextmanager
def get_db():
    conn = psycopg2.connect(_DB_URL, sslmode="require")
    conn.autocommit = False
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def fetch_one(query: str, params: tuple = None) -> dict | None:
    with get_db() as conn:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(query, params)
            row = cur.fetchone()
            return dict(row) if row else None

def fetch_all(query: str, params: tuple = None) -> list[dict]:
    with get_db() as conn:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(query, params)
            return [dict(r) for r in cur.fetchall()]

def execute(query: str, params: tuple = None):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(query, params)

CANDIDATE_COLS = "id, organization_id, name, email, raw_cv_url, parsed_status, created_at, referral_link_id, job_posting_id, cv_filename"
CANDIDATE_COLS_PREFIXED = "c.id, c.organization_id, c.name, c.email, c.raw_cv_url, c.parsed_status, c.created_at, c.referral_link_id, c.job_posting_id, c.cv_filename"

def execute_returning(query: str, params: tuple = None) -> dict | None:
    with get_db() as conn:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(query, params)
            row = cur.fetchone()
            return dict(row) if row else None
