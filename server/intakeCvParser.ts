import OpenAI from "openai";
import fs from "fs";
import { PDFParse } from "pdf-parse";

const openai = new OpenAI();

export async function parseCVForIntake(filePath: string): Promise<any> {
  const fileBuffer = fs.readFileSync(filePath);

  let textContent = "";
  if (filePath.toLowerCase().endsWith('.pdf')) {
    const pdfData = await PDFParse(fileBuffer);
    textContent = pdfData.text;
  } else {
    textContent = fileBuffer.toString('utf-8');
  }

  if (!textContent || textContent.trim().length < 50) {
    return {
      fullName: "",
      graduationYear: null,
      university: "",
      discipline: "",
      generalGrade: "",
      lastEmployer: "",
      lastPosition: "",
      yearsExperience: null,
      skills: [],
      certifications: [],
      projectHistory: [],
    };
  }

  const truncated = textContent.substring(0, 8000);

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are a CV parser for AEC (Architecture, Engineering, Construction) industry candidates. Extract structured data from the CV text. Return ONLY valid JSON with these fields:
{
  "fullName": "string",
  "graduationYear": number or null,
  "university": "string",
  "discipline": "string (e.g., Mechanical Engineering, Civil Engineering, Architecture, Electrical Engineering)",
  "generalGrade": "string or empty",
  "lastEmployer": "string",
  "lastPosition": "string",
  "yearsExperience": number or null (estimate from work history),
  "skills": ["string array of technical skills and tools"],
  "certifications": ["string array"],
  "projectHistory": [{"name": "string", "role": "string", "year": number, "tools": ["string"]}]
}
Be accurate. If a field cannot be determined, use empty string or null.`
      },
      {
        role: "user",
        content: `Parse this CV:\n\n${truncated}`
      }
    ],
    response_format: { type: "json_object" },
    temperature: 0.1,
  });

  const parsed = JSON.parse(response.choices[0].message.content || "{}");
  return parsed;
}
