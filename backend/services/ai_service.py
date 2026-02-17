import os
import json
import asyncio
import logging
from openai import OpenAI

logger = logging.getLogger(__name__)

client = OpenAI(
    api_key=os.environ.get("AI_INTEGRATIONS_OPENAI_API_KEY", ""),
    base_url=os.environ.get("AI_INTEGRATIONS_OPENAI_BASE_URL", "https://api.openai.com/v1"),
)

MODEL = "gpt-4o-mini"


async def ai_parse_cv(raw_text: str) -> dict:
    prompt = f"""Analyze the following resume/CV text and extract structured data. Return a JSON object with these fields:
- summary: brief professional summary (2-3 sentences)
- education: array of objects with {{degree, institution, year, field}}
- experience: array of objects with {{title, company, duration, description}}
- skills: array of skill strings
- tools: array of tool/technology strings
- certifications: array of certification strings
- years_experience: estimated total years (number)
- last_employer: most recent employer name
- last_position: most recent job title
- languages: array of language strings
- key_strengths: array of 3-5 key professional strengths

Resume text:
{raw_text[:8000]}

Return ONLY valid JSON, no markdown."""

    def _call_openai():
        return client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are an expert HR analyst. Extract structured data from resumes accurately. Return only valid JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            max_tokens=4096,
        )

    try:
        response = await asyncio.to_thread(_call_openai)
    except Exception as e:
        logger.error(f"OpenAI CV parsing call failed: {e}")
        raise

    content = response.choices[0].message.content or "{}"
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return {"error": "Failed to parse AI response", "raw": content[:500]}


async def ai_generate_skill_questions(skills: list, tools: list = None, last_position: str = "", count: int = 20) -> list:
    all_competencies = list(set(skills + (tools or [])))
    competencies_str = ", ".join(all_competencies[:20]) if all_competencies else "general professional skills"
    position_context = f"\nThe candidate's most recent role was: {last_position}" if last_position else ""

    prompt = f"""Generate {count} multiple-choice skill verification questions to benchmark a candidate's proficiency across their claimed skills and tools.

CANDIDATE'S SKILLS & TOOLS TO VERIFY:
{competencies_str}
{position_context}

PURPOSE: This is a self-directed skill verification assessment (similar to Workera). The candidate is NOT applying for a specific job — they want to benchmark and certify their skill levels. Questions should verify real competency depth, not surface knowledge.

QUESTION DISTRIBUTION:
- Distribute questions proportionally across the candidate's skills
- Each skill should get at least 1 question if possible
- Include questions at varying difficulty levels per skill (easy, medium, hard) to accurately measure proficiency
- Mix question categories:
  * Applied knowledge (30%) - Can they apply the skill in real scenarios?
  * Problem-solving (20%) - Can they solve problems using this skill?
  * Mini case study / scenario analysis (25%) - Present a realistic workplace situation in 3-5 sentences describing a project challenge, constraint, or decision point. The candidate must analyze the scenario and choose the best course of action. Include specific details like project scope, timelines, constraints, and stakeholder concerns.
  * Situational judgment (15%) - Present a realistic interpersonal or professional dilemma (e.g., disagreeing with a lead's approach, handling competing priorities, navigating quality vs. speed trade-offs). The candidate must choose the most effective professional response.
  * Best practices & advanced concepts (10%) - Do they know industry standards and deeper concepts?

QUESTION FORMAT REQUIREMENTS:
1. Each question MUST be detailed and scenario-based (2-4 sentences providing context)
2. Mini case study questions MUST be 3-5 sentences long, painting a vivid, realistic workplace scenario with specific details before asking the question
3. Situational judgment questions must describe a specific professional situation with enough context for the candidate to evaluate trade-offs
4. Each answer option MUST be substantive (a full phrase or sentence)
5. The explanation MUST be thorough (3-5 sentences explaining why the correct answer is right)

ANTI-GUESSING REQUIREMENTS (CRITICAL):
- ALL 4 answer options MUST be similar in length, detail, and specificity. Never make the correct answer noticeably longer or more detailed than distractors.
- Distractors must be plausible and use correct terminology from the domain. They should sound professional and convincing.
- Include at least one distractor that represents a common misconception or a partially correct approach.
- Vary the correct_index across questions (distribute 0,1,2,3 roughly equally). Do NOT always put the correct answer at index 0.
- Avoid patterns like "all of the above" or "none of the above".
- Each distractor should be a realistic wrong answer that someone with partial knowledge might choose.

For each question provide:
- question_text: detailed scenario-based question (2-4 sentences with context)
- options: array of exactly 4 substantive answer choices (ALL similar in length and detail level)
- correct_index: index (0-3) of the correct answer (vary across questions)
- difficulty: IRT difficulty parameter (-3 to 3, where 0 is medium)
- discrimination: IRT discrimination parameter (0.5 to 2.5)
- category: one of "technical", "reasoning", "case_study", "situational", "domain"
- skill_tags: array of the specific skills this question tests
- explanation: thorough explanation (3-5 sentences)

Return a JSON object with a "questions" array containing all questions."""

    def _call_openai():
        return client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": f"You are an expert psychometrician and skill assessment designer. Create high-quality skill verification questions that accurately benchmark a candidate's proficiency level across their claimed competencies: {competencies_str}. You excel at writing realistic mini case studies and situational judgment scenarios drawn from actual workplace challenges. Ensure questions are varied in difficulty and cover each skill proportionally. Return only valid JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            max_tokens=16384,
        )

    try:
        response = await asyncio.to_thread(_call_openai)
    except Exception as e:
        logger.error(f"OpenAI skill questions call failed: {e}")
        raise

    content = response.choices[0].message.content or '{"questions": []}'
    try:
        data = json.loads(content)
        return data.get("questions", [])
    except json.JSONDecodeError:
        return []


async def ai_generate_questions(job_title: str, skills: list, count: int = 20, job_description: str = "") -> list:
    skills_str = ", ".join(skills[:15]) if skills else "general professional skills"

    specialization_context = ""
    if job_description:
        specialization_context = f"""
Job Description (use this to identify the exact specialization and tailor questions accordingly):
{job_description[:3000]}
"""

    prompt = f"""Generate {count} multiple-choice assessment questions for a **{job_title}** position.

CRITICAL — SPECIALIZATION REQUIREMENT:
Identify the candidate's exact discipline and specialization from the job title and description. Questions MUST be deeply specialized to the specific field, NOT generic.

Examples of how to specialize:
- "Civil Engineer" → ask about structural analysis, soil mechanics, concrete design codes, load calculations
- "Mechanical Engineer" → ask about thermodynamics, machine design, materials science, HVAC systems
- "Electrical Engineer" → ask about circuit design, power systems, control theory, PLC programming
- "Architectural Engineer" → ask about building codes, envelope design, MEP coordination, sustainable design
- "Infrastructure Engineer" → ask about highway design, drainage systems, traffic engineering, earthwork
- "GIS Engineer" → ask about spatial analysis, coordinate systems, remote sensing, geodatabases
- "Structural Engineer" → ask about steel/concrete design, seismic analysis, foundation engineering, FEA
- "Software Engineer" → ask about data structures, system design, algorithms, specific frameworks
- For non-engineering roles, similarly identify the exact specialization and tailor deeply

The questions should test these specific skills: {skills_str}
{specialization_context}

Mix question categories (distribute across all {count} questions):
- Technical knowledge specific to the specialization (30%)
- Problem solving / applied reasoning in the domain (20%)
- Mini case study / scenario analysis (25%) — these MUST present a realistic workplace situation in 3-5 sentences describing a project challenge, constraint, or decision point. The candidate must analyze the scenario and choose the best course of action. Examples: a budget conflict on a project, a technical failure mid-deployment, a design trade-off with competing stakeholder requirements, a resource allocation dilemma, or a quality vs. deadline tension.
- Situational judgment (15%) — present a realistic interpersonal or professional dilemma the candidate might face on the job (e.g., disagreeing with a supervisor's approach, handling a missed deadline by a team member, prioritizing competing urgent requests, navigating client pushback). The candidate must choose the most effective professional response.
- Deep domain expertise and industry standards (10%)

QUESTION FORMAT REQUIREMENTS:
1. Each question MUST be detailed and scenario-based (2-4 sentences providing context, not just a single-line question)
2. Mini case study questions MUST be 3-5 sentences long, painting a vivid, realistic workplace scenario with specific details (project names, timelines, constraints, stakeholder concerns) before asking the question
3. Situational judgment questions must describe a specific professional situation with enough context for the candidate to evaluate trade-offs
4. Each answer option MUST be substantive (a full phrase or sentence, not just a single word or number)
5. The explanation MUST be thorough (3-5 sentences explaining WHY the correct answer is right, WHY alternatives are wrong, and the underlying principle)

ANTI-GUESSING REQUIREMENTS (CRITICAL):
- ALL 4 answer options MUST be similar in length, detail, and specificity. Never make the correct answer noticeably longer or more detailed than distractors.
- Distractors must be plausible and use correct terminology from the domain. They should sound professional and convincing.
- Include at least one distractor that represents a common misconception or a partially correct approach.
- Vary the correct_index across questions (distribute 0,1,2,3 roughly equally). Do NOT always put the correct answer at index 0.
- Avoid patterns like "all of the above" or "none of the above".
- Each distractor should be a realistic wrong answer that someone with partial knowledge might choose.

For each question provide:
- question_text: a detailed, scenario-based question (2-4 sentences with context)
- options: array of exactly 4 substantive answer choices (each a complete phrase or sentence, ALL similar in length and detail level)
- correct_index: index (0-3) of the correct answer (vary across questions)
- difficulty: IRT difficulty parameter (-3 to 3, where 0 is medium)
- discrimination: IRT discrimination parameter (0.5 to 2.5, how well it differentiates)
- category: one of "technical", "reasoning", "case_study", "situational", "domain"
- skill_tags: array of relevant skill tags
- explanation: thorough explanation (3-5 sentences) of why the correct answer is right, what principles apply, and why other options fall short

Return a JSON object with a "questions" array containing all questions."""

    def _call_openai():
        try:
            return client.chat.completions.create(
                model=MODEL,
                messages=[
                    {"role": "system", "content": f"You are an expert psychometrician and assessment designer specializing in {job_title} evaluation. Create high-quality, deeply specialized assessment questions with accurate IRT parameters. You excel at writing realistic mini case studies and situational judgment scenarios drawn from actual workplace challenges in the field. Each question must be scenario-based with rich context and each explanation must teach the candidate something valuable. Ensure questions are varied in difficulty and discriminating. Return only valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"},
                max_tokens=16384,
            )
        except Exception as e:
            logger.error(f"OpenAI API call attempt failed: {e}")
            raise

    max_retries = 2
    last_error = None
    for attempt in range(max_retries + 1):
        try:
            response = await asyncio.to_thread(_call_openai)
            break
        except Exception as e:
            last_error = e
            logger.error(f"OpenAI question generation call failed (attempt {attempt + 1}/{max_retries + 1}): {e}")
            if attempt < max_retries:
                await asyncio.sleep(2 * (attempt + 1))
            else:
                raise last_error

    content = response.choices[0].message.content or '{"questions": []}'
    try:
        data = json.loads(content)
        questions = data.get("questions", [])
        if not questions and isinstance(data, list):
            questions = data
        return questions
    except json.JSONDecodeError:
        cleaned = content.strip()
        if cleaned.endswith(","):
            cleaned = cleaned[:-1]
        if not cleaned.endswith("]}"):
            last_brace = cleaned.rfind("}")
            if last_brace > 0:
                cleaned = cleaned[:last_brace + 1] + "]}"
        try:
            data = json.loads(cleaned)
            return data.get("questions", [])
        except json.JSONDecodeError:
            return []


async def ai_generate_justification(
    candidate_name: str,
    cv_analysis: dict,
    scores: dict,
    assessment_result: dict | None = None
) -> dict:
    context = {
        "candidate": candidate_name,
        "cv_summary": cv_analysis.get("summary", ""),
        "skills": cv_analysis.get("skills", []),
        "experience_years": cv_analysis.get("years_experience", 0),
        "education": cv_analysis.get("education", []),
        "key_strengths": cv_analysis.get("key_strengths", []),
        "technical_score": scores.get("technical", 0),
        "cognitive_score": scores.get("cognitive", 0),
        "behavioral_score": scores.get("behavioral", 0),
        "experience_score": scores.get("experience", 0),
        "final_score": scores.get("final", 0),
    }

    if assessment_result:
        context["irt_theta"] = assessment_result.get("theta", 0)
        context["irt_se"] = assessment_result.get("se", 1)
        context["questions_answered"] = assessment_result.get("questions_answered", 0)

    prompt = f"""Based on the following candidate evaluation data, generate a comprehensive hiring justification report.

Candidate Data:
{json.dumps(context, indent=2)}

Generate a detailed JSON report with:
- recommendation: "Strongly Recommended", "Recommended", "Recommended with Reservations", "Consider for Development", or "Not Recommended"
- confidence_level: "High", "Medium", or "Low"
- overall_assessment: 2-3 sentence summary
- evidence_summary: array of objects with {{category, finding, impact: "positive"|"neutral"|"negative"}}
- risk_factors: array of risk strings
- growth_indicators: array of growth potential strings
- interview_recommendations: array of suggested interview focus areas
- role_fit_analysis: brief analysis of candidate-role alignment
- development_areas: array of areas for professional development

Return ONLY valid JSON."""

    def _call_openai():
        return client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are a senior talent acquisition specialist. Generate evidence-based, defensible hiring justification reports. Be specific and data-driven. Return only valid JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            max_tokens=4096,
        )

    try:
        response = await asyncio.to_thread(_call_openai)
    except Exception as e:
        logger.error(f"OpenAI justification call failed: {e}")
        raise

    content = response.choices[0].message.content or "{}"
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return {"error": "Failed to generate justification", "raw": content[:500]}


async def ai_generate_job_recommendations(prompt: str) -> dict:
    def _call_openai():
        return client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are a senior HR consultant and job description specialist. Generate comprehensive, well-structured job posting details from prompts. Return only valid JSON."},
                {"role": "user", "content": f"""Based on the following description or prompt, generate a complete job posting with assessment criteria.

Prompt: {prompt}

Return a JSON object with:
- title: job title
- description: professional job description (2-3 paragraphs covering role overview, responsibilities, and what makes this role unique)
- skills_required: array of 8-15 specific technical and soft skills needed
- experience_min: minimum years of experience (number)
- key_responsibilities: array of 5-8 key responsibilities
- nice_to_have: array of bonus qualifications
- assessment_focus: array of specific areas to test candidates on
- suggested_questions_prompt: a refined prompt that can be used to generate targeted assessment questions

Be specific and practical. Use industry-standard terminology.
Return ONLY valid JSON."""}
            ],
            response_format={"type": "json_object"},
            max_tokens=4096,
        )

    try:
        response = await asyncio.to_thread(_call_openai)
    except Exception as e:
        logger.error(f"OpenAI job recommendations call failed: {e}")
        raise

    content = response.choices[0].message.content or "{}"
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return {"error": "Failed to generate job recommendations", "raw": content[:500]}


async def ai_generate_career_report(
    candidate_name: str,
    cv_analysis: dict,
    assessment_data: dict,
    behavioral_scores: dict | None = None,
) -> dict:
    context = {
        "candidate": candidate_name,
        "skills": cv_analysis.get("skills", []),
        "tools": cv_analysis.get("tools", []),
        "experience_years": cv_analysis.get("years_experience", 0),
        "education": cv_analysis.get("education", []),
        "last_position": cv_analysis.get("last_position", ""),
        "key_strengths": cv_analysis.get("key_strengths", []),
        "assessment_score": assessment_data.get("score", 0),
        "theta": assessment_data.get("theta", 0),
        "questions_answered": assessment_data.get("questions_answered", 0),
    }

    if behavioral_scores:
        context["personality"] = {
            "openness": behavioral_scores.get("openness", 50),
            "conscientiousness": behavioral_scores.get("conscientiousness", 50),
            "extraversion": behavioral_scores.get("extraversion", 50),
            "agreeableness": behavioral_scores.get("agreeableness", 50),
            "neuroticism": behavioral_scores.get("neuroticism", 50),
        }

    prompt = f"""Based on the following candidate profile and assessment results, generate a personalized career development report.

Candidate Data:
{json.dumps(context, indent=2)}

Generate a JSON report with:
- career_summary: 2-3 sentence overview of where the candidate stands professionally
- talent_analysis: object with {{overall_assessment (2-3 sentences evaluating their talent level), competency_level ("entry"|"intermediate"|"advanced"|"expert"), standout_qualities (array of 3-4 unique qualities that make this candidate stand out), hiring_recommendation (1-2 sentences on what type of roles they'd excel in)}}
- strengths: array of objects with {{area, description, actionable_tip}}
- skill_gaps: array of objects with {{skill, current_proficiency ("none"|"basic"|"intermediate"|"advanced"), market_demand ("high"|"medium"|"low"), gap_severity ("critical"|"moderate"|"minor"), recommendation (specific action to close this gap), market_context (1 sentence explaining why this skill matters in today's job market)}}
- market_benchmarking: object with {{percentile_estimate (0-100 estimated percentile among similar professionals), market_positioning (2-3 sentences on how they compare to peers in the job market), in_demand_skills_matched (array of their skills that are currently in high demand), trending_skills_missing (array of trending skills in their field they should learn), salary_insight (1 sentence general guidance on their market value based on skills), industry_outlook (1-2 sentences on the outlook for their specialization)}}
- development_areas: array of objects with {{area, current_level, target_description, resources: array of specific learning recommendations}}
- career_paths: array of objects with {{role_title, fit_score (0-100), reasoning, timeline (e.g. "6-12 months"), skills_to_develop: array}}
- short_term_goals: array of specific, actionable goals for the next 3-6 months
- long_term_vision: 2-3 sentence forward-looking career trajectory
- learning_roadmap: array of objects with {{topic, priority ("high"|"medium"|"low"), type ("course"|"certification"|"project"|"mentorship"), estimated_duration}}
- personality_insights: brief paragraph on how their personality traits influence their career (only if personality data available)

Make recommendations specific, actionable, and encouraging. Focus on growth rather than deficits. Be realistic about market benchmarking based on their demonstrated skills and assessment performance.
Return ONLY valid JSON."""

    def _call_openai():
        return client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are a senior career coach and talent development specialist. Generate insightful, personalized, and actionable career development reports. Be encouraging but realistic. Return only valid JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            max_tokens=4096,
        )

    try:
        response = await asyncio.to_thread(_call_openai)
    except Exception as e:
        logger.error(f"OpenAI career report call failed: {e}")
        raise

    content = response.choices[0].message.content or "{}"
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return {"error": "Failed to generate career report", "raw": content[:500]}


def generate_embeddings(texts: list[str], dimensions: int = 384) -> list[list[float]]:
    if not texts:
        return []
    response = client.embeddings.create(
        model="text-embedding-3-small",
        input=texts,
        dimensions=dimensions,
    )
    sorted_data = sorted(response.data, key=lambda x: x.index)
    return [d.embedding for d in sorted_data]


def generate_embedding(text: str, dimensions: int = 384) -> list[float]:
    result = generate_embeddings([text], dimensions)
    return result[0] if result else []
