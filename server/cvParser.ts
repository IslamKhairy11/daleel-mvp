import OpenAI from "openai";
import fs from "fs";
import path from "path";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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
    issuing_organization?: string;
    issue_date?: string;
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

export async function parseCVWithAI(cvFilePath: string): Promise<ParsedCVData> {
  try {
    // Read the CV file
    const fileBuffer = fs.readFileSync(cvFilePath);
    const fileExtension = path.extname(cvFilePath).toLowerCase();
    
    // For PDF files, we'll use vision API to extract text
    // For DOC/DOCX, we'll need to extract text first (simplified approach)
    let extractedText = "";
    
    if (fileExtension === ".pdf") {
      // Convert PDF to base64 for vision API
      const base64File = fileBuffer.toString("base64");
      
      // Use GPT-4 Vision to extract text from PDF
      const visionResponse = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Extract all text content from this CV/Resume document. Return only the raw text, no formatting or interpretation.",
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:application/pdf;base64,${base64File}`,
                },
              },
            ],
          },
        ],
        max_tokens: 4000,
      });
      
      extractedText = visionResponse.choices[0].message.content || "";
    } else {
      // For DOC/DOCX, we'll use a simplified text extraction
      // In production, you'd use a library like mammoth.js
      extractedText = fileBuffer.toString("utf-8");
    }

    // Now parse the extracted text into structured data
    const parsingResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert CV parser for the AEC (Architecture, Engineering, Construction) industry. 
Extract structured information from CVs and format it as JSON matching the provided schema.

For the discipline field, classify based on the candidate's primary field:
- "mechanical" for HVAC, MEP, Mechanical Engineering
- "electrical" for Electrical Engineering, Power Systems
- "architectural" for Architecture, Design
- "structural" for Structural Engineering, Civil Engineering
- "other" for any other fields

Be thorough but conservative - only include information you can confidently extract.
Return valid JSON only, no markdown formatting or code blocks.`,
        },
        {
          role: "user",
          content: `Parse this CV and extract information in the following JSON structure:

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
      "issuing_organization": "string",
      "issue_date": "string"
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
${extractedText}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const parsedData = JSON.parse(parsingResponse.choices[0].message.content || "{}");
    
    // Add metadata
    return {
      ...parsedData,
      digital_twin_metadata: {
        version: "1.0",
        last_updated: new Date().toISOString(),
        is_complete: false, // User needs to review
        parsed_by_ai: true,
      },
    };
  } catch (error) {
    console.error("CV parsing error:", error);
    throw new Error(`Failed to parse CV: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}
