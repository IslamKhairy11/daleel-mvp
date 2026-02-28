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

    cur.execute("ALTER TABLE candidate_skill_scores ADD COLUMN IF NOT EXISTS direct_score NUMERIC(5,3) DEFAULT 0;")
    cur.execute("ALTER TABLE candidate_skill_scores ADD COLUMN IF NOT EXISTS inferred_score NUMERIC(5,3) DEFAULT 0;")
    cur.execute("ALTER TABLE candidate_skill_scores ADD COLUMN IF NOT EXISTS mastery_probability NUMERIC(5,4) DEFAULT 0;")
    cur.execute("ALTER TABLE candidate_skill_scores ADD COLUMN IF NOT EXISTS classification VARCHAR(30) DEFAULT 'unclassified';")
    cur.execute("ALTER TABLE candidate_skill_scores ADD COLUMN IF NOT EXISTS confidence_band VARCHAR(20) DEFAULT 'low';")
    cur.execute("ALTER TABLE candidate_skill_scores ADD COLUMN IF NOT EXISTS evidence_sources JSONB DEFAULT '[]';")
    cur.execute("ALTER TABLE candidate_skill_scores ADD COLUMN IF NOT EXISTS mastery_history JSONB DEFAULT '[]';")
    print("Extended candidate_skill_scores with classification fields")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS skill_dependencies (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
        prerequisite_skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
        relationship_strength NUMERIC(3,2) DEFAULT 0.5 CHECK (relationship_strength >= 0 AND relationship_strength <= 1),
        relationship_type VARCHAR(30) DEFAULT 'prerequisite',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(skill_id, prerequisite_skill_id)
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_sd_skill ON skill_dependencies(skill_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_sd_prereq ON skill_dependencies(prerequisite_skill_id);")
    print("Created skill_dependencies table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS domain_proficiency (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID NOT NULL,
        domain_name VARCHAR(200) NOT NULL,
        raw_score NUMERIC(5,1) DEFAULT 0 CHECK (raw_score >= 0 AND raw_score <= 300),
        proficiency_band VARCHAR(30) DEFAULT 'beginning',
        confidence_lower NUMERIC(5,1) DEFAULT 0,
        confidence_upper NUMERIC(5,1) DEFAULT 0,
        skill_count INT DEFAULT 0,
        assessed_skill_count INT DEFAULT 0,
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(candidate_id, domain_name)
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_dp_candidate ON domain_proficiency(candidate_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_dp_domain ON domain_proficiency(domain_name);")
    print("Created domain_proficiency table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS psychometric_monitoring (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        question_id UUID REFERENCES role_questions(id) ON DELETE CASCADE,
        difficulty_drift NUMERIC(5,3) DEFAULT 0,
        discrimination_index NUMERIC(5,3) DEFAULT 0,
        exposure_rate NUMERIC(5,4) DEFAULT 0,
        bias_flags JSONB DEFAULT '{}',
        reliability_coefficient NUMERIC(5,4) DEFAULT 0,
        sample_size INT DEFAULT 0,
        computed_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(question_id)
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_pm_question ON psychometric_monitoring(question_id);")
    print("Created psychometric_monitoring table")

    cur.close()
    conn.close()
    print("V5 migration complete!")


if __name__ == "__main__":
    migrate()
