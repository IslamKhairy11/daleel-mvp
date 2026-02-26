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

    cur.execute("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS plan_type VARCHAR(50) DEFAULT 'free';")
    print("Added plan_type to organizations")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS skills (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(300) NOT NULL,
        category VARCHAR(200),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(name, category)
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_skills_category ON skills(category);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_skills_name ON skills(name);")
    print("Created skills table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS role_skills (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        role_id UUID NOT NULL,
        skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
        weight INT DEFAULT 3 CHECK (weight >= 1 AND weight <= 5),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(role_id, skill_id)
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_role_skills_role ON role_skills(role_id);")
    print("Created role_skills table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS candidate_skill_signals (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID NOT NULL,
        skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
        source VARCHAR(50) NOT NULL DEFAULT 'cv',
        strength NUMERIC(3,2) DEFAULT 0 CHECK (strength >= 0 AND strength <= 1),
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_css_candidate ON candidate_skill_signals(candidate_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_css_skill ON candidate_skill_signals(skill_id);")
    print("Created candidate_skill_signals table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS candidate_skill_profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID NOT NULL,
        skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
        final_score NUMERIC(3,2) DEFAULT 0 CHECK (final_score >= 0 AND final_score <= 1),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(candidate_id, skill_id)
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_csp_candidate ON candidate_skill_profiles(candidate_id);")
    print("Created candidate_skill_profiles table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS decision_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_candidate_id UUID,
        candidate_id UUID,
        action VARCHAR(100) NOT NULL,
        user_id UUID,
        comment TEXT,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_dl_cc ON decision_log(campaign_candidate_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_dl_candidate ON decision_log(candidate_id);")
    print("Created decision_log table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS self_assessments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID,
        candidate_name VARCHAR(500),
        candidate_email VARCHAR(500),
        role_template VARCHAR(300),
        role_category VARCHAR(200),
        skills_assessed JSONB DEFAULT '[]',
        skill_scores JSONB DEFAULT '{}',
        overall_score NUMERIC(5,2) DEFAULT 0,
        confidence_band VARCHAR(50) DEFAULT 'Low',
        badge_level VARCHAR(100),
        is_public BOOLEAN DEFAULT FALSE,
        public_token VARCHAR(100) UNIQUE,
        assessment_data JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_sa_token ON self_assessments(public_token);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_sa_candidate ON self_assessments(candidate_id);")
    print("Created self_assessments table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS candidate_outcomes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_candidate_id UUID,
        candidate_id UUID,
        campaign_id UUID,
        interviewed BOOLEAN DEFAULT FALSE,
        hired BOOLEAN DEFAULT FALSE,
        performance_band VARCHAR(50),
        notes TEXT,
        recorded_by UUID,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_co_cc ON candidate_outcomes(campaign_candidate_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_co_campaign ON candidate_outcomes(campaign_id);")
    print("Created candidate_outcomes table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS calibration_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_id UUID,
        candidate_id UUID,
        predicted_decision VARCHAR(100),
        final_decision VARCHAR(100),
        mismatch_flag BOOLEAN DEFAULT FALSE,
        model_version VARCHAR(50) DEFAULT 'v1',
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_cal_campaign ON calibration_log(campaign_id);")
    print("Created calibration_log table")

    cur.close()
    conn.close()
    print("V3 migration complete!")


if __name__ == "__main__":
    migrate()
