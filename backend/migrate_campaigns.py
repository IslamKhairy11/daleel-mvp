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
    CREATE TABLE IF NOT EXISTS campaigns (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        name VARCHAR(500) NOT NULL,
        project_name VARCHAR(500),
        location VARCHAR(500),
        business_unit VARCHAR(300),
        deadline TIMESTAMPTZ,
        status VARCHAR(50) DEFAULT 'draft',
        settings_json JSONB DEFAULT '{}',
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_campaigns_org ON campaigns(organization_id);")
    print("Created campaigns table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS campaign_roles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
        job_posting_id UUID REFERENCES job_postings(id) ON DELETE SET NULL,
        title VARCHAR(500) NOT NULL,
        discipline VARCHAR(300),
        experience_min INT DEFAULT 0,
        experience_max INT DEFAULT 99,
        hires_needed INT DEFAULT 1,
        assessment_depth VARCHAR(50) DEFAULT 'standard',
        skills_required JSONB DEFAULT '[]',
        skills_preferred JSONB DEFAULT '[]',
        screening_thresholds JSONB DEFAULT '{}',
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_campaign_roles_campaign ON campaign_roles(campaign_id);")
    print("Created campaign_roles table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS workflow_configs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
        campaign_role_id UUID REFERENCES campaign_roles(id) ON DELETE CASCADE,
        config_json JSONB NOT NULL DEFAULT '[]',
        version INT DEFAULT 1,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    print("Created workflow_configs table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS campaign_candidates (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
        campaign_role_id UUID REFERENCES campaign_roles(id) ON DELETE CASCADE,
        candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
        stage VARCHAR(100) DEFAULT 'sourced',
        status VARCHAR(50) DEFAULT 'active',
        score_summary JSONB DEFAULT '{}',
        screening_decision VARCHAR(50),
        final_decision VARCHAR(50),
        decided_by UUID REFERENCES users(id),
        decided_at TIMESTAMPTZ,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(campaign_role_id, candidate_id)
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_cc_campaign ON campaign_candidates(campaign_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_cc_role ON campaign_candidates(campaign_role_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_cc_candidate ON campaign_candidates(candidate_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_cc_stage ON campaign_candidates(stage);")
    print("Created campaign_candidates table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS screening_results (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_candidate_id UUID REFERENCES campaign_candidates(id) ON DELETE CASCADE,
        rules_applied JSONB DEFAULT '[]',
        ai_summary JSONB DEFAULT '{}',
        decision VARCHAR(50) NOT NULL DEFAULT 'pending',
        decision_reason TEXT,
        confidence FLOAT DEFAULT 0.0,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_screening_cc ON screening_results(campaign_candidate_id);")
    print("Created screening_results table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS approval_decisions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        campaign_candidate_id UUID REFERENCES campaign_candidates(id) ON DELETE CASCADE,
        decided_by UUID REFERENCES users(id),
        decision VARCHAR(50) NOT NULL,
        comments TEXT,
        previous_decision VARCHAR(50),
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_approval_cc ON approval_decisions(campaign_candidate_id);")
    print("Created approval_decisions table")

    cur.execute("""
    CREATE TABLE IF NOT EXISTS audit_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        actor_id UUID REFERENCES users(id),
        entity_type VARCHAR(100) NOT NULL,
        entity_id UUID,
        action VARCHAR(200) NOT NULL,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS idx_audit_org ON audit_log(organization_id);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity_type, entity_id);")
    print("Created audit_log table")

    cur.close()
    conn.close()
    print("Campaign tables migration complete!")

if __name__ == "__main__":
    migrate()
