import OpenAI from "openai";
import { db } from "./storage";
import { caseSimulations, InsertCaseSimulation, SUPPORTED_INDUSTRIES } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

type Industry = typeof SUPPORTED_INDUSTRIES[number];
type SeniorityLevel = "entry" | "junior" | "mid" | "senior" | "lead" | "principal" | "executive";

export interface GeneratedCase {
  title: string;
  scenarioText: string;
  context: string;
  deliverables: string[];
  evaluationRubric: {
    criteria: string;
    weight: number;
    scoringGuide: { score: number; description: string }[];
  }[];
  expectedInputTypes: ("text" | "file" | "link" | "mixed")[];
  timeEstimateMinutes: number;
  difficulty: "beginner" | "intermediate" | "advanced";
}

const SENIORITY_COMPLEXITY: Record<SeniorityLevel, string> = {
  entry: "Simple scenario with clear steps, focus on basic execution",
  junior: "Straightforward problem with some ambiguity, test foundational skills",
  mid: "Realistic scenario requiring independent problem-solving and trade-off decisions",
  senior: "Complex multi-stakeholder scenario requiring strategic thinking and leadership",
  lead: "High-stakes scenario with competing priorities and team coordination aspects",
  principal: "Organization-level challenge requiring vision, influence, and innovation",
  executive: "Strategic business scenario with board-level implications"
};

const INDUSTRY_SCENARIOS: Record<Industry, string[]> = {
  aec: ["project delay recovery", "design conflict resolution", "client scope change", "regulatory compliance issue", "coordination failure", "budget overrun mitigation"],
  technology: ["system outage recovery", "technical debt decision", "architecture migration", "team scaling challenge", "product launch pressure", "security incident response"],
  finance: ["market volatility response", "compliance audit preparation", "client portfolio restructure", "risk assessment scenario", "fraud detection case", "investment decision analysis"],
  healthcare: ["patient safety incident", "resource allocation crisis", "compliance gap resolution", "care coordination challenge", "technology implementation", "quality improvement initiative"],
  operations: ["supply chain disruption", "capacity planning challenge", "process optimization", "vendor crisis management", "quality control failure", "demand forecasting issue"],
  manufacturing: ["production line failure", "quality defect investigation", "lean implementation", "safety incident response", "new product launch", "supplier quality issue"],
  retail: ["inventory crisis", "customer experience failure", "seasonal planning challenge", "omnichannel integration", "pricing strategy decision", "store operations issue"],
  energy: ["grid stability challenge", "renewable integration", "regulatory compliance", "asset maintenance decision", "sustainability initiative", "community engagement"],
  consulting: ["difficult client situation", "project scope creep", "team conflict resolution", "tight deadline delivery", "stakeholder management", "methodology adaptation"],
  legal: ["complex case strategy", "contract negotiation impasse", "compliance investigation", "client confidentiality issue", "resource allocation decision", "precedent research challenge"],
  education: ["curriculum change implementation", "student performance crisis", "stakeholder engagement", "technology adoption", "assessment redesign", "resource constraint navigation"],
  other: ["cross-functional collaboration", "change management challenge", "resource constraint situation", "stakeholder alignment", "process improvement", "crisis response"]
};

export async function generateCaseSimulation(
  role: string,
  industry: Industry,
  seniorityLevel: SeniorityLevel,
  targetSkills: string[]
): Promise<GeneratedCase> {
  const complexityGuide = SENIORITY_COMPLEXITY[seniorityLevel];
  const scenarioTypes = INDUSTRY_SCENARIOS[industry];
  const randomScenarioType = scenarioTypes[Math.floor(Math.random() * scenarioTypes.length)];
  
  const prompt = `You are an expert case study designer for professional skill assessment. Create a realistic, engaging case simulation.

ROLE: ${role}
INDUSTRY: ${industry}
SENIORITY: ${seniorityLevel}
TARGET SKILLS TO ASSESS: ${targetSkills.join(", ")}
SCENARIO TYPE HINT: ${randomScenarioType}

COMPLEXITY GUIDELINE: ${complexityGuide}

Create a case that:
1. Is 5-10 minutes to read and understand
2. Uses plain business language (not academic or verbose)
3. Presents a realistic challenge that would actually occur in this role
4. Requires the candidate to demonstrate the target skills
5. Has clear deliverables that can be evaluated
6. Can be completed through written response, file upload, or links to work

IMPORTANT:
- Start the scenario with a realistic "you just joined" or "you're responsible for" context
- Include specific but realistic numbers, dates, constraints
- Make stakeholders and their concerns feel real
- The challenge should have no single "right answer" but clear better/worse approaches

Respond with JSON:
{
  "title": "Brief descriptive title (5-8 words)",
  "scenarioText": "The full scenario text (3-5 paragraphs, around 300-500 words). Written in second person ('You...'). Include specific context, constraints, and the core challenge.",
  "context": "Additional background context about the organization, project, or situation (1-2 paragraphs)",
  "deliverables": ["List of 2-4 specific deliverables expected from the candidate"],
  "evaluationRubric": [
    {
      "criteria": "Criterion name",
      "weight": 0.25,
      "scoringGuide": [
        {"score": 1, "description": "What a 1/5 response looks like"},
        {"score": 3, "description": "What a 3/5 response looks like"},
        {"score": 5, "description": "What a 5/5 response looks like"}
      ]
    }
  ],
  "expectedInputTypes": ["text", "file", "link", "mixed"],
  "timeEstimateMinutes": 15,
  "difficulty": "beginner|intermediate|advanced"
}

The rubric should have 3-5 criteria that together assess all target skills.`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from AI");
  }

  return JSON.parse(content) as GeneratedCase;
}

export async function getOrCreateCaseSimulation(
  role: string,
  industry: Industry,
  seniorityLevel: SeniorityLevel,
  targetSkills: string[],
  skillMapId?: string
): Promise<{ id: string; case: GeneratedCase; cached: boolean }> {
  const existing = await db
    .select()
    .from(caseSimulations)
    .where(
      and(
        eq(caseSimulations.role, role),
        eq(caseSimulations.industry, industry),
        eq(caseSimulations.seniorityLevel, seniorityLevel),
        eq(caseSimulations.isActive, true)
      )
    )
    .limit(5);

  const matchingCase = existing.find(c => {
    const caseSkills = c.targetSkills || [];
    return targetSkills.every(skill => 
      caseSkills.some(cs => cs.toLowerCase().includes(skill.toLowerCase()))
    );
  });

  if (matchingCase) {
    await db
      .update(caseSimulations)
      .set({ usageCount: (matchingCase.usageCount || 0) + 1 })
      .where(eq(caseSimulations.id, matchingCase.id));

    return {
      id: matchingCase.id,
      case: {
        title: matchingCase.title,
        scenarioText: matchingCase.scenarioText,
        context: matchingCase.context || "",
        deliverables: matchingCase.deliverables || [],
        evaluationRubric: matchingCase.evaluationRubric as GeneratedCase["evaluationRubric"],
        expectedInputTypes: matchingCase.expectedInputTypes as GeneratedCase["expectedInputTypes"],
        timeEstimateMinutes: matchingCase.timeEstimateMinutes || 15,
        difficulty: matchingCase.difficulty as GeneratedCase["difficulty"]
      },
      cached: true
    };
  }

  const generated = await generateCaseSimulation(role, industry, seniorityLevel, targetSkills);
  
  const [inserted] = await db
    .insert(caseSimulations)
    .values({
      skillMapId: skillMapId || null,
      role,
      industry,
      seniorityLevel,
      targetSkills,
      title: generated.title,
      scenarioText: generated.scenarioText,
      context: generated.context,
      deliverables: generated.deliverables,
      evaluationRubric: generated.evaluationRubric,
      expectedInputTypes: generated.expectedInputTypes,
      timeEstimateMinutes: generated.timeEstimateMinutes,
      difficulty: generated.difficulty,
      generatedBy: "llm",
      isActive: true,
      usageCount: 1
    })
    .returning();

  return {
    id: inserted.id,
    case: generated,
    cached: false
  };
}

export async function getCaseById(id: string) {
  const [caseRecord] = await db
    .select()
    .from(caseSimulations)
    .where(eq(caseSimulations.id, id))
    .limit(1);
  
  return caseRecord || null;
}
