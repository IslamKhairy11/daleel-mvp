from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone, timedelta
from backend.database import fetch_all, fetch_one, execute, execute_returning
from backend.deps import get_current_user_dep
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/platform-metrics")
async def get_platform_metrics(user=Depends(get_current_user_dep)):
    org_id = str(user.organization_id)

    total_jobs = fetch_one(
        "SELECT COUNT(*) as cnt FROM job_postings WHERE organization_id = %s", (org_id,)
    )
    active_jobs = fetch_one(
        "SELECT COUNT(*) as cnt FROM job_postings WHERE organization_id = %s AND status = 'active'", (org_id,)
    )
    total_candidates = fetch_one(
        "SELECT COUNT(*) as cnt FROM candidates c JOIN job_postings jp ON c.job_posting_id = jp.id WHERE jp.organization_id = %s", (org_id,)
    )
    total_assessments = fetch_one(
        """SELECT COUNT(*) as cnt FROM assessment_sessions s 
           JOIN candidates c ON s.candidate_id = c.id 
           JOIN job_postings jp ON c.job_posting_id = jp.id 
           WHERE jp.organization_id = %s AND s.status = 'completed'""", (org_id,)
    )
    total_links = fetch_one(
        """SELECT COUNT(*) as cnt FROM referral_links rl 
           JOIN job_postings jp ON rl.job_posting_id = jp.id 
           WHERE jp.organization_id = %s""", (org_id,)
    )
    total_link_uses = fetch_one(
        """SELECT COALESCE(SUM(rl.uses_count), 0) as cnt FROM referral_links rl 
           JOIN job_postings jp ON rl.job_posting_id = jp.id 
           WHERE jp.organization_id = %s""", (org_id,)
    )
    total_campaigns = fetch_one(
        "SELECT COUNT(*) as cnt FROM campaigns WHERE organization_id = %s", (org_id,)
    )
    scored_candidates = fetch_one(
        """SELECT COUNT(*) as cnt FROM potential_scores ps 
           JOIN candidates c ON ps.candidate_id = c.id 
           JOIN job_postings jp ON c.job_posting_id = jp.id 
           WHERE jp.organization_id = %s""", (org_id,)
    )

    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    new_candidates_week = fetch_one(
        """SELECT COUNT(*) as cnt FROM candidates c 
           JOIN job_postings jp ON c.job_posting_id = jp.id 
           WHERE jp.organization_id = %s AND c.created_at >= %s""", (org_id, week_ago)
    )
    new_candidates_month = fetch_one(
        """SELECT COUNT(*) as cnt FROM candidates c 
           JOIN job_postings jp ON c.job_posting_id = jp.id 
           WHERE jp.organization_id = %s AND c.created_at >= %s""", (org_id, month_ago)
    )

    return {
        "total_jobs": total_jobs["cnt"] if total_jobs else 0,
        "active_jobs": active_jobs["cnt"] if active_jobs else 0,
        "total_candidates": total_candidates["cnt"] if total_candidates else 0,
        "total_assessments_completed": total_assessments["cnt"] if total_assessments else 0,
        "total_referral_links": total_links["cnt"] if total_links else 0,
        "total_link_clicks": total_link_uses["cnt"] if total_link_uses else 0,
        "total_campaigns": total_campaigns["cnt"] if total_campaigns else 0,
        "scored_candidates": scored_candidates["cnt"] if scored_candidates else 0,
        "new_candidates_this_week": new_candidates_week["cnt"] if new_candidates_week else 0,
        "new_candidates_this_month": new_candidates_month["cnt"] if new_candidates_month else 0,
    }


@router.get("/referral-analytics")
async def get_referral_analytics(user=Depends(get_current_user_dep)):
    org_id = str(user.organization_id)

    links = fetch_all(
        """SELECT rl.id, rl.slug, rl.token, rl.uses_count, rl.max_uses, rl.is_active, rl.created_at,
                  jp.title as job_title, jp.id as job_id,
                  (SELECT COUNT(*) FROM candidates c WHERE c.referral_link_id = rl.id) as candidate_count
           FROM referral_links rl
           JOIN job_postings jp ON rl.job_posting_id = jp.id
           WHERE jp.organization_id = %s
           ORDER BY rl.uses_count DESC""",
        (org_id,)
    )

    total_clicks = sum(l.get("uses_count", 0) or 0 for l in links)
    total_conversions = sum(l.get("candidate_count", 0) or 0 for l in links)
    conversion_rate = (total_conversions / total_clicks * 100) if total_clicks > 0 else 0

    return {
        "links": links,
        "total_clicks": total_clicks,
        "total_conversions": total_conversions,
        "conversion_rate": round(conversion_rate, 1),
    }


@router.get("/candidate-pipeline")
async def get_candidate_pipeline(user=Depends(get_current_user_dep)):
    org_id = str(user.organization_id)

    pipeline = fetch_all(
        """SELECT 
             jp.title as job_title,
             jp.id as job_id,
             COUNT(c.id) as total_candidates,
             COUNT(CASE WHEN c.parsed_status = 'parsed' THEN 1 END) as cv_parsed,
             COUNT(CASE WHEN EXISTS (
               SELECT 1 FROM assessment_sessions s WHERE s.candidate_id = c.id AND s.status = 'completed'
             ) THEN 1 END) as assessed,
             COUNT(CASE WHEN ps.final_potential_score IS NOT NULL THEN 1 END) as scored,
             COUNT(CASE WHEN ps.final_potential_score >= 70 THEN 1 END) as high_potential
           FROM candidates c
           JOIN job_postings jp ON c.job_posting_id = jp.id
           LEFT JOIN potential_scores ps ON ps.candidate_id = c.id
           WHERE jp.organization_id = %s
           GROUP BY jp.id, jp.title
           ORDER BY total_candidates DESC""",
        (org_id,)
    )

    return pipeline


@router.get("/score-distribution")
async def get_score_distribution(user=Depends(get_current_user_dep)):
    org_id = str(user.organization_id)

    scores = fetch_all(
        """SELECT 
             ps.final_potential_score, ps.technical_score, 
             ps.behavioral_alignment, ps.experience_depth, ps.cognitive_score,
             c.name as candidate_name, jp.title as job_title
           FROM potential_scores ps
           JOIN candidates c ON ps.candidate_id = c.id
           JOIN job_postings jp ON c.job_posting_id = jp.id
           WHERE jp.organization_id = %s AND ps.final_potential_score IS NOT NULL
           ORDER BY ps.final_potential_score DESC""",
        (org_id,)
    )

    ranges = {"0-20": 0, "21-40": 0, "41-60": 0, "61-80": 0, "81-100": 0}
    for s in scores:
        score = float(s.get("final_potential_score", 0) or 0)
        if score <= 20: ranges["0-20"] += 1
        elif score <= 40: ranges["21-40"] += 1
        elif score <= 60: ranges["41-60"] += 1
        elif score <= 80: ranges["61-80"] += 1
        else: ranges["81-100"] += 1

    dim_averages = {"technical": 0, "behavioral": 0, "experience": 0, "cognitive": 0}
    if scores:
        dim_averages["technical"] = round(sum(float(s.get("technical_score", 0) or 0) for s in scores) / len(scores), 1)
        dim_averages["behavioral"] = round(sum(float(s.get("behavioral_alignment", 0) or 0) for s in scores) / len(scores), 1)
        dim_averages["experience"] = round(sum(float(s.get("experience_depth", 0) or 0) for s in scores) / len(scores), 1)
        dim_averages["cognitive"] = round(sum(float(s.get("cognitive_score", 0) or 0) for s in scores) / len(scores), 1)

    return {
        "scores": scores,
        "distribution": ranges,
        "dimension_averages": dim_averages,
        "total_scored": len(scores),
    }


@router.get("/seo-pages")
async def get_seo_pages(user=Depends(get_current_user_dep)):
    org_id = str(user.organization_id)

    jobs = fetch_all(
        """SELECT jp.id, jp.title, jp.description, jp.status, jp.created_at,
                  (SELECT COUNT(*) FROM referral_links rl WHERE rl.job_posting_id = jp.id) as link_count,
                  (SELECT COUNT(*) FROM candidates c WHERE c.job_posting_id = jp.id) as candidate_count
           FROM job_postings jp WHERE jp.organization_id = %s ORDER BY jp.created_at DESC""",
        (org_id,)
    )

    links = fetch_all(
        """SELECT rl.slug, rl.token, rl.uses_count, rl.is_active, jp.title as job_title
           FROM referral_links rl
           JOIN job_postings jp ON rl.job_posting_id = jp.id
           WHERE jp.organization_id = %s AND rl.is_active = true
           ORDER BY rl.created_at DESC""",
        (org_id,)
    )

    pages = [
        {"path": "/", "title": "Daleel.ai - Landing Page", "type": "landing", "status": "live", "indexed": True},
        {"path": "/login", "title": "Login - Daleel.ai", "type": "auth", "status": "live", "indexed": False},
        {"path": "/register", "title": "Register - Daleel.ai", "type": "auth", "status": "live", "indexed": False},
        {"path": "/apply", "title": "Apply - Daleel.ai", "type": "public", "status": "live", "indexed": True},
    ]

    for link in links:
        slug_or_token = link.get("slug") or link.get("token")
        pages.append({
            "path": f"/refer/{slug_or_token}",
            "title": f"{link['job_title']} - Apply via Daleel.ai",
            "type": "referral",
            "status": "active" if link.get("is_active") else "inactive",
            "indexed": True,
            "clicks": link.get("uses_count", 0),
        })

    return {
        "pages": pages,
        "total_indexed": sum(1 for p in pages if p.get("indexed")),
        "total_pages": len(pages),
        "active_referral_links": len([l for l in links if l.get("is_active")]),
        "jobs_with_descriptions": len([j for j in jobs if j.get("description")]),
        "jobs_without_descriptions": len([j for j in jobs if not j.get("description")]),
    }


@router.get("/activity-timeline")
async def get_activity_timeline(
    days: int = Query(default=30, ge=1, le=90),
    user=Depends(get_current_user_dep)
):
    org_id = str(user.organization_id)
    since = datetime.now(timezone.utc) - timedelta(days=days)

    daily_candidates = fetch_all(
        """SELECT DATE(c.created_at) as date, COUNT(*) as count
           FROM candidates c
           JOIN job_postings jp ON c.job_posting_id = jp.id
           WHERE jp.organization_id = %s AND c.created_at >= %s
           GROUP BY DATE(c.created_at)
           ORDER BY date""",
        (org_id, since)
    )

    daily_assessments = fetch_all(
        """SELECT DATE(s.completed_at) as date, COUNT(*) as count
           FROM assessment_sessions s
           JOIN candidates c ON s.candidate_id = c.id
           JOIN job_postings jp ON c.job_posting_id = jp.id
           WHERE jp.organization_id = %s AND s.status = 'completed' AND s.completed_at >= %s
           GROUP BY DATE(s.completed_at)
           ORDER BY date""",
        (org_id, since)
    )

    return {
        "daily_candidates": [{"date": str(d["date"]), "count": d["count"]} for d in daily_candidates],
        "daily_assessments": [{"date": str(d["date"]), "count": d["count"]} for d in daily_assessments],
    }
