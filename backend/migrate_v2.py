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
    CREATE TABLE IF NOT EXISTS job_postings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id),
        title VARCHAR(500) NOT NULL,
        description TEXT,
        skills_required JSONB DEFAULT '[]',
        experience_min INT DEFAULT 0,
        status VARCHAR(50) DEFAULT 'active',
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    print("Created job_postings")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS referral_links (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        job_posting_id UUID REFERENCES job_postings(id) ON DELETE CASCADE,
        token VARCHAR(64) UNIQUE NOT NULL,
        created_by UUID REFERENCES users(id),
        expires_at TIMESTAMPTZ,
        max_uses INT DEFAULT 0,
        uses_count INT DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_referral_links_token ON referral_links(token);")
    cur.execute("ALTER TABLE referral_links ADD COLUMN IF NOT EXISTS slug VARCHAR(200);")
    cur.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_referral_links_slug ON referral_links(slug) WHERE slug IS NOT NULL;")
    print("Created referral_links")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS assessment_questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        job_posting_id UUID REFERENCES job_postings(id) ON DELETE SET NULL,
        candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
        category VARCHAR(100) NOT NULL DEFAULT 'general',
        skill_tags JSONB DEFAULT '[]',
        question_text TEXT NOT NULL,
        options JSONB NOT NULL,
        correct_index INT NOT NULL DEFAULT 0,
        difficulty FLOAT NOT NULL DEFAULT 0.0,
        discrimination FLOAT NOT NULL DEFAULT 1.0,
        guessing FLOAT NOT NULL DEFAULT 0.25,
        explanation TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    print("Created assessment_questions")

    cur.execute("DROP TABLE IF EXISTS responses CASCADE;")
    cur.execute("DROP TABLE IF EXISTS assessment_sessions CASCADE;")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS assessment_sessions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
        job_posting_id UUID REFERENCES job_postings(id) ON DELETE SET NULL,
        status VARCHAR(50) DEFAULT 'in_progress',
        theta FLOAT DEFAULT 0.0,
        se FLOAT DEFAULT 1.0,
        questions_answered INT DEFAULT 0,
        max_questions INT DEFAULT 20,
        started_at TIMESTAMPTZ DEFAULT NOW(),
        completed_at TIMESTAMPTZ
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_assessment_sessions_candidate ON assessment_sessions(candidate_id);")
    print("Created assessment_sessions")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS assessment_responses (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id UUID REFERENCES assessment_sessions(id) ON DELETE CASCADE,
        question_id UUID REFERENCES assessment_questions(id),
        selected_index INT NOT NULL,
        is_correct BOOLEAN NOT NULL,
        response_time_ms INT DEFAULT 0,
        theta_after FLOAT DEFAULT 0.0,
        se_after FLOAT DEFAULT 1.0,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    print("Created assessment_responses")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS ai_reports (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
        job_posting_id UUID REFERENCES job_postings(id) ON DELETE SET NULL,
        report_type VARCHAR(100) DEFAULT 'justification',
        cv_analysis JSONB,
        skills_extracted JSONB,
        justification_text TEXT,
        justification_json JSONB,
        model_used VARCHAR(100),
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_ai_reports_candidate ON ai_reports(candidate_id);")
    print("Created ai_reports")

    cur.execute("ALTER TABLE candidates ADD COLUMN IF NOT EXISTS referral_link_id UUID REFERENCES referral_links(id);")
    cur.execute("ALTER TABLE candidates ADD COLUMN IF NOT EXISTS job_posting_id UUID REFERENCES job_postings(id);")
    print("Updated candidates table")

    cur.execute("ALTER TABLE assessment_sessions ADD COLUMN IF NOT EXISTS tab_switch_count INT DEFAULT 0;")
    cur.execute("ALTER TABLE assessment_sessions ADD COLUMN IF NOT EXISTS total_time_ms BIGINT DEFAULT 0;")
    cur.execute("ALTER TABLE assessment_sessions ADD COLUMN IF NOT EXISTS integrity_events JSONB DEFAULT '[]'::jsonb;")
    print("Added assessment analytics columns to sessions")

    cur.execute("ALTER TABLE assessment_responses ADD COLUMN IF NOT EXISTS tab_switches INT DEFAULT 0;")
    cur.execute("ALTER TABLE assessment_responses ADD COLUMN IF NOT EXISTS focus_lost_duration_ms INT DEFAULT 0;")
    print("Added assessment analytics columns to responses")

    cur.close()
    conn.close()
    print("All tables created successfully!")

if __name__ == "__main__":
    migrate()
