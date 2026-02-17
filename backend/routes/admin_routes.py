import os
import hashlib
import logging
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, HTTPException, Depends, Request, Response
from pydantic import BaseModel
from backend.database import fetch_one, fetch_all
from backend.deps import get_current_user_dep

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/admin", tags=["admin"])

FOUNDER_EMAIL = "islamkoshak@outlook.com"


def require_founder():
    async def _check(user=Depends(get_current_user_dep)):
        if user.email != FOUNDER_EMAIL and user.role != "admin":
            raise HTTPException(status_code=403, detail="Founder access required")
        return user
    return _check


@router.get("/analytics/platform")
async def get_platform_analytics(user=Depends(require_founder())):
    total_users = fetch_one("SELECT COUNT(*) as cnt FROM users") or {"cnt": 0}
    total_candidates = fetch_one("SELECT COUNT(*) as cnt FROM candidates") or {"cnt": 0}
    total_jobs = fetch_one("SELECT COUNT(*) as cnt FROM job_postings") or {"cnt": 0}
    total_campaigns = fetch_one("SELECT COUNT(*) as cnt FROM campaigns") or {"cnt": 0}
    total_assessments = fetch_one("SELECT COUNT(*) as cnt FROM assessment_sessions") or {"cnt": 0}
    completed_assessments = fetch_one("SELECT COUNT(*) as cnt FROM assessment_sessions WHERE status = 'completed'") or {"cnt": 0}
    total_referral_links = fetch_one("SELECT COUNT(*) as cnt FROM referral_links") or {"cnt": 0}
    total_reports = fetch_one("SELECT COUNT(*) as cnt FROM ai_reports") or {"cnt": 0}
    total_orgs = fetch_one("SELECT COUNT(DISTINCT organization_id) as cnt FROM users WHERE organization_id IS NOT NULL") or {"cnt": 0}

    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    new_candidates_week = fetch_one(
        "SELECT COUNT(*) as cnt FROM candidates WHERE created_at >= %s", (week_ago,)
    ) or {"cnt": 0}
    new_candidates_month = fetch_one(
        "SELECT COUNT(*) as cnt FROM candidates WHERE created_at >= %s", (month_ago,)
    ) or {"cnt": 0}
    new_users_week = fetch_one(
        "SELECT COUNT(*) as cnt FROM users WHERE created_at >= %s", (week_ago,)
    ) or {"cnt": 0}
    new_users_month = fetch_one(
        "SELECT COUNT(*) as cnt FROM users WHERE created_at >= %s", (month_ago,)
    ) or {"cnt": 0}
    assessments_week = fetch_one(
        "SELECT COUNT(*) as cnt FROM assessment_sessions WHERE created_at >= %s", (week_ago,)
    ) or {"cnt": 0}

    return {
        "overview": {
            "total_users": total_users["cnt"],
            "total_candidates": total_candidates["cnt"],
            "total_jobs": total_jobs["cnt"],
            "total_campaigns": total_campaigns["cnt"],
            "total_assessments": total_assessments["cnt"],
            "completed_assessments": completed_assessments["cnt"],
            "total_referral_links": total_referral_links["cnt"],
            "total_reports": total_reports["cnt"],
            "total_organizations": total_orgs["cnt"],
        },
        "growth": {
            "new_candidates_week": new_candidates_week["cnt"],
            "new_candidates_month": new_candidates_month["cnt"],
            "new_users_week": new_users_week["cnt"],
            "new_users_month": new_users_month["cnt"],
            "assessments_week": assessments_week["cnt"],
        },
    }


@router.get("/analytics/funnel")
async def get_funnel_analytics(user=Depends(require_founder())):
    total_links = fetch_one("SELECT COUNT(*) as cnt FROM referral_links") or {"cnt": 0}
    total_link_uses = fetch_one("SELECT COALESCE(SUM(uses_count), 0) as cnt FROM referral_links") or {"cnt": 0}
    total_candidates = fetch_one("SELECT COUNT(*) as cnt FROM candidates") or {"cnt": 0}
    started_assessments = fetch_one("SELECT COUNT(DISTINCT candidate_id) as cnt FROM assessment_sessions") or {"cnt": 0}
    completed_assessments = fetch_one("SELECT COUNT(DISTINCT candidate_id) as cnt FROM assessment_sessions WHERE status = 'completed'") or {"cnt": 0}
    scored_candidates = fetch_one("SELECT COUNT(*) as cnt FROM potential_scores") or {"cnt": 0}
    reports_generated = fetch_one("SELECT COUNT(*) as cnt FROM ai_reports") or {"cnt": 0}

    return {
        "funnel": [
            {"stage": "Referral Links Created", "count": total_links["cnt"]},
            {"stage": "Link Clicks (Uses)", "count": total_link_uses["cnt"]},
            {"stage": "Candidates Registered", "count": total_candidates["cnt"]},
            {"stage": "Assessments Started", "count": started_assessments["cnt"]},
            {"stage": "Assessments Completed", "count": completed_assessments["cnt"]},
            {"stage": "AI Scored", "count": scored_candidates["cnt"]},
            {"stage": "Reports Generated", "count": reports_generated["cnt"]},
        ]
    }


@router.get("/analytics/jobs-performance")
async def get_jobs_performance(user=Depends(require_founder())):
    jobs = fetch_all("""
        SELECT jp.id, jp.title, jp.status, jp.created_at,
               (SELECT COUNT(*) FROM candidates c WHERE c.job_posting_id = jp.id) as candidate_count,
               (SELECT COUNT(*) FROM referral_links rl WHERE rl.job_posting_id = jp.id) as link_count,
               (SELECT COALESCE(SUM(rl.uses_count), 0) FROM referral_links rl WHERE rl.job_posting_id = jp.id) as link_clicks,
               (SELECT COUNT(*) FROM assessment_questions aq WHERE aq.job_posting_id = jp.id) as question_count,
               (SELECT COUNT(*) FROM assessment_sessions asess JOIN candidates c2 ON c2.id = asess.candidate_id WHERE c2.job_posting_id = jp.id AND asess.status = 'completed') as completed_assessments,
               (SELECT AVG(ps.final_potential_score) FROM potential_scores ps JOIN candidates c3 ON c3.id = ps.candidate_id WHERE c3.job_posting_id = jp.id) as avg_score
        FROM job_postings jp
        ORDER BY jp.created_at DESC
    """)
    return {"jobs": jobs}


@router.get("/analytics/candidates-timeline")
async def get_candidates_timeline(user=Depends(require_founder())):
    timeline = fetch_all("""
        SELECT DATE(created_at) as date, COUNT(*) as count
        FROM candidates
        WHERE created_at >= NOW() - INTERVAL '90 days'
        GROUP BY DATE(created_at)
        ORDER BY date
    """)
    return {"timeline": timeline}


@router.get("/analytics/assessment-stats")
async def get_assessment_stats(user=Depends(require_founder())):
    score_distribution = fetch_all("""
        SELECT 
            CASE 
                WHEN final_potential_score >= 80 THEN 'Excellent (80-100)'
                WHEN final_potential_score >= 60 THEN 'Good (60-79)'
                WHEN final_potential_score >= 40 THEN 'Average (40-59)'
                ELSE 'Below Average (0-39)'
            END as range,
            COUNT(*) as count
        FROM potential_scores
        GROUP BY range
        ORDER BY MIN(final_potential_score) DESC
    """)

    dimension_averages = fetch_one("""
        SELECT 
            ROUND(AVG(technical_score)::numeric, 1) as avg_technical,
            ROUND(AVG(cognitive_score)::numeric, 1) as avg_cognitive,
            ROUND(AVG(behavioral_alignment)::numeric, 1) as avg_behavioral,
            ROUND(AVG(experience_depth)::numeric, 1) as avg_experience,
            ROUND(AVG(final_potential_score)::numeric, 1) as avg_overall
        FROM potential_scores
    """) or {}

    completion_rate = fetch_one("""
        SELECT 
            COUNT(*) as total,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
            COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress,
            COUNT(CASE WHEN status = 'abandoned' THEN 1 END) as abandoned
        FROM assessment_sessions
    """) or {}

    return {
        "score_distribution": score_distribution,
        "dimension_averages": dimension_averages,
        "completion_rate": completion_rate,
    }


@router.get("/analytics/referral-links")
async def get_referral_analytics(user=Depends(require_founder())):
    links = fetch_all("""
        SELECT rl.id, rl.slug, rl.token, rl.uses_count, rl.max_uses, rl.is_active, rl.created_at,
               jp.title as job_title,
               (SELECT COUNT(*) FROM candidates c WHERE c.referral_link_id = rl.id) as conversions
        FROM referral_links rl
        JOIN job_postings jp ON jp.id = rl.job_posting_id
        ORDER BY rl.uses_count DESC
        LIMIT 50
    """)
    return {"links": links}


@router.get("/analytics/organizations")
async def get_organization_analytics(user=Depends(require_founder())):
    orgs = fetch_all("""
        SELECT o.id, o.name, o.created_at,
               (SELECT COUNT(*) FROM users u WHERE u.organization_id = o.id) as user_count,
               (SELECT COUNT(*) FROM job_postings jp WHERE jp.organization_id = o.id) as job_count,
               (SELECT COUNT(*) FROM campaigns c WHERE c.organization_id = o.id) as campaign_count
        FROM organizations o
        ORDER BY o.created_at DESC
    """)
    return {"organizations": orgs}


@router.get("/analytics/recent-activity")
async def get_recent_activity(user=Depends(require_founder())):
    recent_candidates = fetch_all("""
        SELECT c.name, c.email, c.created_at, jp.title as job_title
        FROM candidates c
        LEFT JOIN job_postings jp ON jp.id = c.job_posting_id
        ORDER BY c.created_at DESC
        LIMIT 20
    """)

    recent_assessments = fetch_all("""
        SELECT asess.status, asess.created_at, c.name as candidate_name, jp.title as job_title
        FROM assessment_sessions asess
        JOIN candidates c ON c.id = asess.candidate_id
        LEFT JOIN job_postings jp ON jp.id = c.job_posting_id
        ORDER BY asess.created_at DESC
        LIMIT 20
    """)

    return {
        "recent_candidates": recent_candidates,
        "recent_assessments": recent_assessments,
    }
