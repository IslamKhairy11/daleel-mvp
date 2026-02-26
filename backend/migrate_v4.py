import os
import psycopg2
from urllib.parse import quote_plus


def get_connection():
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
    return psycopg2.connect(cs, sslmode="require")


def migrate():
    conn = get_connection()
    conn.autocommit = True
    cur = conn.cursor()

    cur.execute("""
    CREATE TABLE IF NOT EXISTS roles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(300) NOT NULL,
        version INT DEFAULT 1,
        description TEXT,
        experience_level VARCHAR(50),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_roles_name ON roles(name);")
    print("Created roles table")

    cur.execute("ALTER TABLE role_skills ADD COLUMN IF NOT EXISTS required_level INT DEFAULT 3 CHECK (required_level >= 1 AND required_level <= 5);")
    print("Added required_level to role_skills")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS role_questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
        skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
        type VARCHAR(20) NOT NULL CHECK (type IN ('mcq', 'numerical', 'scenario', 'decision')),
        question_text TEXT NOT NULL,
        options JSONB,
        expected_answer TEXT,
        solution_logic TEXT,
        scoring_rubric TEXT,
        initial_difficulty INT DEFAULT 3 CHECK (initial_difficulty >= 1 AND initial_difficulty <= 5),
        cognitive_level VARCHAR(20) DEFAULT 'application' CHECK (cognitive_level IN ('recall', 'application', 'analysis')),
        discrimination_estimate VARCHAR(10) DEFAULT 'medium' CHECK (discrimination_estimate IN ('low', 'medium', 'high')),
        calibration_status VARCHAR(20) DEFAULT 'uncalibrated' CHECK (calibration_status IN ('uncalibrated', 'calibrating', 'calibrated')),
        role_version INT DEFAULT 1,
        question_version INT DEFAULT 1,
        times_served INT DEFAULT 0,
        times_correct INT DEFAULT 0,
        avg_response_time_ms NUMERIC DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_rq_role ON role_questions(role_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_rq_skill ON role_questions(skill_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_rq_type ON role_questions(type);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_rq_calibration ON role_questions(calibration_status);")
    print("Created role_questions table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS assessment_attempts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID NOT NULL,
        role_id UUID REFERENCES roles(id) ON DELETE SET NULL,
        total_score NUMERIC(5,2) DEFAULT 0,
        total_response_time_ms BIGINT DEFAULT 0,
        questions_answered INT DEFAULT 0,
        theta NUMERIC(5,3) DEFAULT 0,
        se NUMERIC(5,3) DEFAULT 1,
        status VARCHAR(20) DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        completed_at TIMESTAMPTZ
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_aa_candidate ON assessment_attempts(candidate_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_aa_role ON assessment_attempts(role_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_aa_status ON assessment_attempts(status);")
    print("Created assessment_attempts table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS attempt_responses (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        attempt_id UUID REFERENCES assessment_attempts(id) ON DELETE CASCADE,
        question_id UUID REFERENCES role_questions(id) ON DELETE SET NULL,
        answer TEXT,
        score NUMERIC(3,2) DEFAULT 0 CHECK (score >= 0 AND score <= 1),
        is_correct BOOLEAN DEFAULT false,
        response_time_ms INT DEFAULT 0,
        theta_after NUMERIC(5,3),
        se_after NUMERIC(5,3),
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_ar_attempt ON attempt_responses(attempt_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_ar_question ON attempt_responses(question_id);")
    print("Created attempt_responses table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS candidate_skill_scores (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID NOT NULL,
        skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
        ability NUMERIC(5,3) DEFAULT 0,
        confidence NUMERIC(3,2) DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 1),
        attempts_count INT DEFAULT 0,
        last_update TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(candidate_id, skill_id)
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_css2_candidate ON candidate_skill_scores(candidate_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_css2_skill ON candidate_skill_scores(skill_id);")
    print("Created candidate_skill_scores table")

    cur.close()
    conn.close()
    print("V4 migration complete!")


if __name__ == "__main__":
    migrate()
