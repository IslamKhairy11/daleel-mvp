import json
from backend.database import fetch_all, fetch_one, execute_returning, execute
from backend.services.ai_service import generate_embeddings as ai_generate_embeddings, generate_embedding as ai_generate_embedding


def store_candidate_skill_embeddings(candidate_id: str, skills: list[str], tools: list[str]):
    all_items = []
    for s in skills:
        if isinstance(s, str) and s.strip():
            all_items.append(("skill", s.strip()))
    for t in tools:
        if isinstance(t, str) and t.strip():
            all_items.append(("tool", t.strip()))

    if not all_items:
        return

    texts = [f"{item_type}: {name}" for item_type, name in all_items]
    try:
        embeddings = ai_generate_embeddings(texts)
    except Exception:
        return

    execute(
        "DELETE FROM candidate_skill_embeddings WHERE candidate_id = %s",
        (candidate_id,)
    )

    for i, (item_type, name) in enumerate(all_items):
        vec_str = "[" + ",".join(str(v) for v in embeddings[i]) + "]"
        execute_returning(
            """INSERT INTO candidate_skill_embeddings (candidate_id, skill_name, skill_type, embedding)
               VALUES (%s, %s, %s, %s::vector)
               RETURNING candidate_id""",
            (candidate_id, name, item_type, vec_str)
        )


def store_job_skill_embeddings(job_posting_id: str, skills_required: list[str]):
    skills = [s.strip() for s in skills_required if isinstance(s, str) and s.strip()]
    if not skills:
        return

    texts = [f"skill: {s}" for s in skills]
    try:
        embeddings = ai_generate_embeddings(texts)
    except Exception:
        return

    execute(
        "DELETE FROM job_skill_embeddings WHERE job_posting_id = %s",
        (job_posting_id,)
    )

    for i, skill in enumerate(skills):
        vec_str = "[" + ",".join(str(v) for v in embeddings[i]) + "]"
        execute_returning(
            """INSERT INTO job_skill_embeddings (job_posting_id, skill_name, embedding)
               VALUES (%s, %s, %s::vector)
               RETURNING job_posting_id""",
            (job_posting_id, skill, vec_str)
        )


def compute_skill_match(candidate_id: str, job_posting_id: str) -> dict:
    candidate_skills = fetch_all(
        "SELECT skill_name, skill_type, embedding FROM candidate_skill_embeddings WHERE candidate_id = %s",
        (candidate_id,)
    )
    job_skills = fetch_all(
        "SELECT skill_name, embedding FROM job_skill_embeddings WHERE job_posting_id = %s",
        (job_posting_id,)
    )

    if not job_skills:
        job = fetch_one("SELECT skills_required FROM job_postings WHERE id = %s", (job_posting_id,))
        if job:
            skills_req = job.get("skills_required", [])
            if isinstance(skills_req, str):
                skills_req = json.loads(skills_req)
            if skills_req:
                store_job_skill_embeddings(job_posting_id, skills_req)
                job_skills = fetch_all(
                    "SELECT skill_name, embedding FROM job_skill_embeddings WHERE job_posting_id = %s",
                    (job_posting_id,)
                )

    if not job_skills or not candidate_skills:
        job = fetch_one("SELECT skills_required FROM job_postings WHERE id = %s", (job_posting_id,))
        job_required = []
        if job:
            jr = job.get("skills_required", [])
            if isinstance(jr, str):
                jr = json.loads(jr)
            job_required = jr if isinstance(jr, list) else []

        candidate_skill_names = [cs["skill_name"].lower() for cs in candidate_skills] if candidate_skills else []
        profile = fetch_one(
            "SELECT skills_json, tools_json FROM candidate_profiles WHERE candidate_id = %s",
            (candidate_id,)
        )
        if profile and not candidate_skill_names:
            sk = profile.get("skills_json") or []
            tl = profile.get("tools_json") or []
            if isinstance(sk, str):
                sk = json.loads(sk)
            if isinstance(tl, str):
                tl = json.loads(tl)
            candidate_skill_names = [s.lower() if isinstance(s, str) else str(s).lower() for s in (sk + tl)]

        matched = []
        missing = []
        for req in job_required:
            req_lower = req.lower()
            if any(req_lower in cs or cs in req_lower for cs in candidate_skill_names):
                matched.append(req)
            else:
                missing.append(req)

        match_pct = (len(matched) / len(job_required) * 100) if job_required else 0
        return {
            "match_percentage": round(match_pct, 1),
            "matched_skills": matched,
            "missing_skills": missing,
            "extra_skills": [s for s in candidate_skill_names if not any(s in r.lower() or r.lower() in s for r in job_required)],
            "details": [],
        }

    matched_skills = []
    missing_skills = []
    match_details = []

    for js in job_skills:
        best_score = 0.0
        best_match = None

        for cs in candidate_skills:
            similarity = fetch_one(
                "SELECT 1 - (%s::vector <=> %s::vector) as similarity",
                (str(js["embedding"]), str(cs["embedding"]))
            )
            sim = float(similarity["similarity"]) if similarity else 0.0
            if sim > best_score:
                best_score = sim
                best_match = cs["skill_name"]

        match_details.append({
            "required_skill": js["skill_name"],
            "best_match": best_match,
            "similarity": round(best_score, 3),
        })

        if best_score >= 0.65:
            matched_skills.append({
                "required": js["skill_name"],
                "candidate_skill": best_match,
                "similarity": round(best_score, 3),
            })
        else:
            missing_skills.append(js["skill_name"])

    candidate_skill_names = [cs["skill_name"] for cs in candidate_skills]
    matched_req_names = [m["candidate_skill"] for m in matched_skills]
    extra_skills = [s for s in candidate_skill_names if s not in matched_req_names]

    match_pct = (len(matched_skills) / len(job_skills) * 100) if job_skills else 0

    return {
        "match_percentage": round(match_pct, 1),
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "extra_skills": extra_skills,
        "details": match_details,
    }
