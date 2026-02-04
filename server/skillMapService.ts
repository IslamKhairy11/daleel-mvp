import OpenAI from "openai";
import { db } from "./storage";
import { skillMaps, InsertSkillMap, SUPPORTED_INDUSTRIES, SUPPORTED_MARKETS } from "@shared/schema";
import { eq, and } from "drizzle-orm";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

type Industry = typeof SUPPORTED_INDUSTRIES[number];
type Market = typeof SUPPORTED_MARKETS[number];
type SeniorityLevel = "entry" | "junior" | "mid" | "senior" | "lead" | "principal" | "executive";

export interface SkillMapSkill {
  skillName: string;
  category: "technical" | "domain" | "tool" | "soft" | "leadership" | "process";
  importance: "critical" | "important" | "nice_to_have";
  verificationMethods: ("case_simulation" | "artifact_upload" | "tool_output" | "structured_response" | "external_link")[];
  expectedOutputTypes: ("short_text" | "long_text" | "file_upload" | "spreadsheet" | "design_file" | "code" | "link")[];
  evaluationCriteria: string[];
  timeEstimateMinutes: number;
}

export interface GeneratedSkillMap {
  role: string;
  industry: Industry;
  market: Market;
  seniorityLevel: SeniorityLevel;
  skills: SkillMapSkill[];
}

const INDUSTRY_CONTEXT: Record<Industry, string> = {
  aec: "Architecture, Engineering, and Construction industry - focus on project delivery, BIM, CAD, building codes, construction management",
  technology: "Software and technology industry - focus on coding, system design, agile, product development",
  finance: "Financial services industry - focus on analysis, compliance, risk management, financial modeling",
  healthcare: "Healthcare industry - focus on patient care, medical systems, compliance, clinical operations",
  operations: "Operations and supply chain - focus on logistics, process optimization, efficiency",
  manufacturing: "Manufacturing industry - focus on production, quality control, lean processes",
  retail: "Retail and e-commerce - focus on inventory, customer experience, merchandising",
  energy: "Energy sector - focus on sustainability, grid management, renewable resources",
  consulting: "Professional consulting - focus on client delivery, strategy, problem-solving",
  legal: "Legal services - focus on research, compliance, contract management",
  education: "Education sector - focus on curriculum, pedagogy, student outcomes",
  other: "General business - focus on core professional competencies"
};

export async function generateSkillMap(
  role: string,
  industry: Industry,
  market: Market = "global",
  seniorityLevel: SeniorityLevel = "mid"
): Promise<GeneratedSkillMap> {
  const industryContext = INDUSTRY_CONTEXT[industry];
  
  const prompt = `You are an expert talent assessment architect. Generate a comprehensive skill verification map for the following role.

ROLE: ${role}
INDUSTRY: ${industry} (${industryContext})
MARKET: ${market}
SENIORITY: ${seniorityLevel}

Generate a skill map that:
1. Identifies 6-10 key skills required for this role
2. For each skill, specify:
   - Category (technical, domain, tool, soft, leadership, process)
   - Importance level (critical, important, nice_to_have)
   - Best verification methods (case_simulation, artifact_upload, tool_output, structured_response, external_link)
   - Expected output types from candidates (short_text, long_text, file_upload, spreadsheet, design_file, code, link)
   - Specific evaluation criteria (3-5 measurable criteria)
   - Time estimate in minutes for verification (5-30 min typically)

IMPORTANT:
- Be industry-specific, not generic
- Consider ${market} market context and standards
- Adjust complexity for ${seniorityLevel} level
- Prioritize skills that can be verified through evidence, not just self-report

Respond with a JSON object:
{
  "skills": [
    {
      "skillName": "Skill name",
      "category": "technical|domain|tool|soft|leadership|process",
      "importance": "critical|important|nice_to_have",
      "verificationMethods": ["case_simulation", "artifact_upload"],
      "expectedOutputTypes": ["short_text", "file_upload"],
      "evaluationCriteria": ["Criterion 1", "Criterion 2", "Criterion 3"],
      "timeEstimateMinutes": 15
    }
  ]
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from AI");
  }

  const parsed = JSON.parse(content);
  
  return {
    role,
    industry,
    market,
    seniorityLevel,
    skills: parsed.skills as SkillMapSkill[]
  };
}

export async function getOrCreateSkillMap(
  role: string,
  industry: Industry,
  market: Market = "global",
  seniorityLevel: SeniorityLevel = "mid"
): Promise<{ id: string; skills: SkillMapSkill[]; cached: boolean }> {
  const existing = await db
    .select()
    .from(skillMaps)
    .where(
      and(
        eq(skillMaps.role, role),
        eq(skillMaps.industry, industry),
        eq(skillMaps.market, market),
        eq(skillMaps.seniorityLevel, seniorityLevel),
        eq(skillMaps.isActive, true)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    return {
      id: existing[0].id,
      skills: existing[0].skills as SkillMapSkill[],
      cached: true
    };
  }

  const generated = await generateSkillMap(role, industry, market, seniorityLevel);
  
  const [inserted] = await db
    .insert(skillMaps)
    .values({
      role: generated.role,
      industry: generated.industry,
      market: generated.market,
      seniorityLevel: generated.seniorityLevel,
      skills: generated.skills,
      generatedBy: "llm",
      isActive: true
    })
    .returning();

  return {
    id: inserted.id,
    skills: inserted.skills as SkillMapSkill[],
    cached: false
  };
}

export async function getSkillMapById(id: string) {
  const [skillMap] = await db
    .select()
    .from(skillMaps)
    .where(eq(skillMaps.id, id))
    .limit(1);
  
  return skillMap || null;
}
