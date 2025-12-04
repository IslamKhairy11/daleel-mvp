import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function generateWithRetry(prompt: string, maxRetries: number = 3): Promise<string> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      return response.text();
    } catch (error: any) {
      console.error(`[CV Parser] Attempt ${attempt + 1} failed:`, error.message);
      
      if (error.status === 429) {
        const waitTime = Math.pow(2, attempt) * 5000;
        console.log(`[CV Parser] Rate limited. Waiting ${waitTime/1000}s before retry...`);
        await sleep(waitTime);
        continue;
      }
      
      if (attempt === maxRetries - 1) {
        throw error;
      }
    }
  }
  throw new Error("Max retries exceeded");
}

export interface ParsedCVData {
  personal_info: {
    full_name?: string;
    nationality?: string;
    location?: string;
    date_of_birth?: string;
  };
  contact_info: {
    email?: string;
    phone?: string;
    linkedin?: string;
  };
  professional_summary: {
    title?: string;
    discipline?: "mechanical" | "electrical" | "architectural" | "structural" | "other";
    years_of_experience?: number;
    availability?: string;
    summary?: string;
  };
  work_experience?: Array<{
    company: string;
    position: string;
    start_date: string;
    end_date?: string;
    description?: string;
  }>;
  education?: Array<{
    institution: string;
    degree: string;
    field_of_study: string;
    graduation_date?: string;
  }>;
  certifications?: Array<{
    name: string;
    year: number;
  }>;
  skills: {
    technical_skills?: Record<string, string[]>;
    soft_skills?: string[];
  };
  projects?: Array<{
    name: string;
    description?: string;
    role?: string;
    technologies?: string[];
  }>;
  languages?: Array<{
    language: string;
    proficiency: string;
  }>;
  career_preferences?: {
    preferred_roles?: string[];
    preferred_locations?: string[];
    work_type?: string;
  };
}

export async function parseCVWithAI(cvFilePath: string): Promise<any> {
  try {
    // Read the CV file
    const fileBuffer = fs.readFileSync(cvFilePath);
    const fileExtension = path.extname(cvFilePath).toLowerCase();
    
    // Extract text from the file based on type
    let extractedText = "";
    
    if (fileExtension === ".pdf") {
      // Use pdf-parse to extract text from PDF
      const parser = new PDFParse({ data: fileBuffer });
      const result = await parser.getText();
      extractedText = result.text;
      await parser.destroy(); // Clean up resources
    } else if (fileExtension === ".docx" || fileExtension === ".doc") {
      // For DOC/DOCX, we'll do basic text extraction
      // In production, you'd use a library like mammoth.js for proper DOCX parsing
      // For now, we'll try to extract any readable text
      extractedText = fileBuffer.toString("utf-8").replace(/[^\x20-\x7E\n]/g, " ");
    } else {
      throw new Error(`Unsupported file type: ${fileExtension}`);
    }

    // Ensure we have some text to parse
    if (!extractedText || extractedText.trim().length < 50) {
      throw new Error("Unable to extract sufficient text from CV file");
    }

    // Now parse the extracted text into structured data using Gemini
    const systemPrompt = `You are an expert CV parser for the AEC (Architecture, Engineering, Construction) industry. 
Extract structured information from CVs and format it as JSON matching the provided schema.

For the discipline field, classify based on the candidate's primary field:
- "mechanical" for HVAC, MEP, Mechanical Engineering
- "electrical" for Electrical Engineering, Power Systems
- "architectural" for Architecture, Design
- "structural" for Structural Engineering, Civil Engineering
- "other" for any other fields

Be thorough but conservative - only include information you can confidently extract.
Return valid JSON only, no markdown formatting or code blocks.`;

    const userPrompt = `Parse this CV and extract information in the following JSON structure:

{
  "personal_info": {
    "full_name": "string",
    "nationality": "string (if mentioned)",
    "location": "string (current city/country)",
    "date_of_birth": "string (YYYY-MM-DD if mentioned)"
  },
  "contact_info": {
    "email": "string",
    "phone": "string",
    "linkedin": "string (profile URL if mentioned)"
  },
  "professional_summary": {
    "title": "string (current or most recent job title)",
    "discipline": "mechanical|electrical|architectural|structural|other",
    "years_of_experience": number,
    "availability": "string (e.g., Immediate, 2 weeks notice)",
    "summary": "string (brief professional summary)"
  },
  "work_experience": [
    {
      "company": "string",
      "position": "string",
      "start_date": "string (YYYY-MM or YYYY)",
      "end_date": "string or null if current",
      "description": "string"
    }
  ],
  "education": [
    {
      "institution": "string",
      "degree": "string (e.g., Bachelor of Engineering)",
      "field_of_study": "string",
      "graduation_date": "string (YYYY-MM or YYYY)"
    }
  ],
  "certifications": [
    {
      "name": "string",
      "year": number (e.g., 2023)
    }
  ],
  "skills": {
    "technical_skills": {
      "Software": ["Revit", "AutoCAD", "etc"],
      "Engineering": ["HVAC Design", "etc"],
      "Other Categories": ["skill1", "skill2"]
    },
    "soft_skills": ["Leadership", "Communication", "etc"]
  },
  "projects": [
    {
      "name": "string",
      "description": "string",
      "role": "string",
      "technologies": ["tech1", "tech2"]
    }
  ],
  "languages": [
    {
      "language": "string",
      "proficiency": "Native|Fluent|Professional|Basic"
    }
  ],
  "career_preferences": {
    "preferred_roles": ["role1", "role2"],
    "preferred_locations": ["location1", "location2"],
    "work_type": "On-site|Remote|Hybrid"
  }
}

CV Content:
${extractedText}`;

    const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;
    
    // Use retry logic to handle rate limiting
    console.log("[CV Parser] Calling AI model to parse CV...");
    const responseText = await generateWithRetry(fullPrompt);
    console.log("[CV Parser] AI response received successfully");
    
    // Clean up the response in case it has markdown code blocks
    let cleanedText = responseText.trim();
    if (cleanedText.startsWith("```json")) {
      cleanedText = cleanedText.replace(/```json\n?/g, "").replace(/```\n?$/g, "");
    } else if (cleanedText.startsWith("```")) {
      cleanedText = cleanedText.replace(/```\n?/g, "");
    }
    
    const parsedData = JSON.parse(cleanedText);
    
    // Helper function to safely parse numbers
    const safeParseNumber = (value: any, defaultValue: number = 0): number => {
      if (typeof value === 'number' && !isNaN(value)) return value;
      if (typeof value === 'string') {
        const parsed = parseInt(value, 10);
        return isNaN(parsed) ? defaultValue : parsed;
      }
      return defaultValue;
    };
    
    // Validate discipline against allowed values
    const validDisciplines = ["mechanical", "electrical", "architectural", "structural"];
    const rawDiscipline = parsedData.professional_summary?.discipline?.toLowerCase?.() || "";
    const discipline = validDisciplines.includes(rawDiscipline) ? rawDiscipline : undefined;
    
    // Transform AI output to match the form's expected structure
    const transformedData = {
      personal_info: {
        full_name: parsedData.personal_info?.full_name || "",
        nationality: parsedData.personal_info?.nationality || "",
        location: parsedData.personal_info?.location || "",
        preferred_countries: [],
        contact: {
          email: parsedData.contact_info?.email || "",
          linkedin: parsedData.contact_info?.linkedin || "",
        },
      },
      professional_summary: {
        title: parsedData.professional_summary?.title || "",
        summary: parsedData.professional_summary?.summary || "",
        years_of_experience: safeParseNumber(parsedData.professional_summary?.years_of_experience, 0),
        career_level: "",
        employment_status: "",
        availability: parsedData.professional_summary?.availability || "",
        discipline: discipline,
      },
      skills: {
        technical_skills: parsedData.skills?.technical_skills || {},
        soft_skills: parsedData.skills?.soft_skills || [],
      },
      certifications: (parsedData.certifications || []).map((cert: any) => ({
        name: cert.name || "",
        year: safeParseNumber(cert.year, new Date().getFullYear()),
      })),
      projects: (parsedData.projects || []).map((proj: any) => ({
        project_name: proj.name || proj.project_name || "",
        role: proj.role || "",
        scope: [],
        tools_used: proj.technologies || [],
        project_size: "",
        year: safeParseNumber(proj.year, new Date().getFullYear()),
        key_achievements: proj.description ? [proj.description] : [],
      })),
      work_experience: parsedData.work_experience || [],
      education: parsedData.education || [],
      languages: parsedData.languages || [],
      career_preferences: {
        desired_roles: parsedData.career_preferences?.preferred_roles || [],
        industries: [],
        salary_expectation_usd: undefined,
        work_mode: parsedData.career_preferences?.work_type || "",
        preferred_team_culture: [],
      },
      digital_twin_metadata: {
        version: "1.0",
        last_updated: new Date().toISOString(),
        is_complete: false,
        parsed_by_ai: true,
      },
    };
    
    console.log("[CV Parser] Transformed data structure:", JSON.stringify(transformedData.personal_info));
    return transformedData;
  } catch (error) {
    console.error("CV parsing error:", error);
    throw new Error(`Failed to parse CV: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}
