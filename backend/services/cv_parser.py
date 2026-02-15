import os
import json
import re
import pdfplumber
from backend.database import execute_returning, fetch_one
from backend.config import UPLOAD_DIR


def extract_text_from_pdf(file_path: str) -> str:
    text = ""
    with pdfplumber.open(file_path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text.strip()


def parse_cv_text(raw_text: str) -> dict:
    sections = {
        "education": [],
        "experience": [],
        "skills": [],
        "tools": [],
        "years_experience": 0,
        "last_employer": None,
        "last_position": None,
    }

    lines = raw_text.split("\n")
    current_section = None
    section_content = []

    education_keywords = ["education", "academic", "degree", "university", "college", "qualification"]
    experience_keywords = ["experience", "employment", "work history", "career", "professional"]
    skills_keywords = ["skills", "competencies", "expertise", "proficiencies", "capabilities"]
    tools_keywords = ["tools", "software", "technologies", "tech stack", "applications"]

    for line in lines:
        lower = line.lower().strip()
        if any(k in lower for k in education_keywords) and len(lower) < 50:
            if current_section and section_content:
                sections[current_section] = _parse_section(current_section, section_content)
            current_section = "education"
            section_content = []
        elif any(k in lower for k in experience_keywords) and len(lower) < 50:
            if current_section and section_content:
                sections[current_section] = _parse_section(current_section, section_content)
            current_section = "experience"
            section_content = []
        elif any(k in lower for k in skills_keywords) and len(lower) < 50:
            if current_section and section_content:
                sections[current_section] = _parse_section(current_section, section_content)
            current_section = "skills"
            section_content = []
        elif any(k in lower for k in tools_keywords) and len(lower) < 50:
            if current_section and section_content:
                sections[current_section] = _parse_section(current_section, section_content)
            current_section = "tools"
            section_content = []
        elif current_section:
            section_content.append(line.strip())

    if current_section and section_content:
        sections[current_section] = _parse_section(current_section, section_content)

    year_pattern = re.findall(r'20\d{2}|19\d{2}', raw_text)
    if year_pattern:
        years = [int(y) for y in year_pattern]
        if len(years) >= 2:
            sections["years_experience"] = max(years) - min(years)

    if sections["experience"] and isinstance(sections["experience"], list) and len(sections["experience"]) > 0:
        last = sections["experience"][0]
        if isinstance(last, dict):
            sections["last_employer"] = last.get("company", last.get("employer"))
            sections["last_position"] = last.get("title", last.get("position"))
        elif isinstance(last, str):
            sections["last_position"] = last

    if not sections["skills"]:
        common_skills = [
            "python", "javascript", "typescript", "react", "node", "sql", "java",
            "c++", "aws", "docker", "kubernetes", "git", "agile", "scrum",
            "project management", "leadership", "communication", "data analysis",
            "machine learning", "deep learning", "tensorflow", "pytorch",
            "revit", "autocad", "bim", "navisworks", "civil 3d", "primavera",
            "ms project", "excel", "power bi", "tableau",
        ]
        found = []
        lower_text = raw_text.lower()
        for skill in common_skills:
            if skill in lower_text:
                found.append(skill.title())
        sections["skills"] = found

    return sections


def _parse_section(section_type: str, lines: list[str]) -> list:
    items = []
    current_item = []

    for line in lines:
        if not line.strip():
            if current_item:
                items.append(" ".join(current_item))
                current_item = []
        else:
            current_item.append(line)

    if current_item:
        items.append(" ".join(current_item))

    if section_type in ("skills", "tools"):
        flat = []
        for item in items:
            parts = re.split(r'[,;•·\|]', item)
            flat.extend([p.strip() for p in parts if p.strip()])
        return flat

    if section_type == "experience":
        parsed = []
        for item in items:
            parsed.append({"description": item})
        return parsed

    return items


async def process_cv(candidate_id: str, file_path: str) -> dict:
    raw_text = extract_text_from_pdf(file_path)
    parsed = parse_cv_text(raw_text)
    parsed["raw_text"] = raw_text

    execute_returning(
        """INSERT INTO candidate_profiles (candidate_id, education_json, experience_json,
           skills_json, tools_json, years_experience, last_employer, last_position)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
           ON CONFLICT (candidate_id) DO UPDATE SET
           education_json = EXCLUDED.education_json,
           experience_json = EXCLUDED.experience_json,
           skills_json = EXCLUDED.skills_json,
           tools_json = EXCLUDED.tools_json,
           years_experience = EXCLUDED.years_experience,
           last_employer = EXCLUDED.last_employer,
           last_position = EXCLUDED.last_position
           RETURNING candidate_id""",
        (
            candidate_id,
            json.dumps(parsed["education"]),
            json.dumps(parsed["experience"]),
            json.dumps(parsed["skills"]),
            json.dumps(parsed["tools"]),
            parsed["years_experience"],
            parsed["last_employer"],
            parsed["last_position"],
        )
    )

    from backend.database import execute
    execute(
        "UPDATE candidates SET parsed_status = 'parsed' WHERE id = %s",
        (candidate_id,)
    )

    return parsed
