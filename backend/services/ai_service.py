import os
import json
from openai import OpenAI

client = OpenAI(
    api_key=os.environ.get("AI_INTEGRATIONS_OPENAI_API_KEY", ""),
    base_url=os.environ.get("AI_INTEGRATIONS_OPENAI_BASE_URL", "https://api.openai.com/v1"),
)

MODEL = "gpt-5-mini"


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

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": "You are an expert HR analyst. Extract structured data from resumes accurately. Return only valid JSON."},
            {"role": "user", "content": prompt}
        ],
        response_format={"type": "json_object"},
        max_completion_tokens=4096,
    )

    content = response.choices[0].message.content or "{}"
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return {"error": "Failed to parse AI response", "raw": content[:500]}


async def ai_generate_questions(job_title: str, skills: list, count: int = 20) -> list:
    skills_str = ", ".join(skills[:15]) if skills else "general professional skills"

    prompt = f"""Generate {count} multiple-choice assessment questions for a {job_title} position.
The questions should test these skills: {skills_str}

Mix question categories:
- Technical knowledge (40%)
- Problem solving / logical reasoning (25%)
- Situational judgment (20%)
- Domain expertise (15%)

For each question provide:
- question_text: the question
- options: array of exactly 4 answer choices
- correct_index: index (0-3) of the correct answer
- difficulty: IRT difficulty parameter (-3 to 3, where 0 is medium)
- discrimination: IRT discrimination parameter (0.5 to 2.5, how well it differentiates)
- category: one of "technical", "reasoning", "situational", "domain"
- skill_tags: array of relevant skill tags
- explanation: brief explanation of the correct answer

Return a JSON object with a "questions" array containing all questions."""

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": "You are an expert psychometrician and assessment designer. Create high-quality assessment questions with accurate IRT parameters. Ensure questions are varied in difficulty and discriminating. Return only valid JSON."},
            {"role": "user", "content": prompt}
        ],
        response_format={"type": "json_object"},
        max_completion_tokens=8192,
    )

    content = response.choices[0].message.content or '{"questions": []}'
    try:
        data = json.loads(content)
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

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": "You are a senior talent acquisition specialist. Generate evidence-based, defensible hiring justification reports. Be specific and data-driven. Return only valid JSON."},
            {"role": "user", "content": prompt}
        ],
        response_format={"type": "json_object"},
        max_completion_tokens=4096,
    )

    content = response.choices[0].message.content or "{}"
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return {"error": "Failed to generate justification", "raw": content[:500]}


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
