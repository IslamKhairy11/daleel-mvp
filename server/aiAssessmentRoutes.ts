import { Router, Request, Response } from "express";
import OpenAI from "openai";
import { z } from "zod";

const router = Router();

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const generateUseCaseSchema = z.object({
  skillId: z.string(),
});

const evaluateResponseSchema = z.object({
  useCaseId: z.string(),
  skillId: z.string(),
  response: z.string().min(50),
});

const daleelyQuerySchema = z.object({
  query: z.string(),
  context: z.object({
    currentPage: z.string().optional(),
    selectedCandidates: z.array(z.string()).optional(),
    jobPostingId: z.string().optional(),
  }).optional(),
});

const skillInfo: Record<string, { name: string; category: string; description: string }> = {
  "revit": { name: "Revit", category: "BIM Tools", description: "Autodesk Revit for Building Information Modeling" },
  "autocad": { name: "AutoCAD", category: "CAD Tools", description: "2D and 3D computer-aided design" },
  "bim-coordination": { name: "BIM Coordination", category: "Management", description: "Coordinating BIM processes across disciplines" },
  "structural-analysis": { name: "Structural Analysis", category: "Engineering", description: "Structural engineering analysis and design" },
  "mep-design": { name: "MEP Design", category: "Engineering", description: "Mechanical, Electrical, and Plumbing design" },
  "project-management": { name: "Project Management", category: "Management", description: "AEC project management and delivery" },
  "sustainability": { name: "Sustainability Design", category: "Specialty", description: "Sustainable and green building design" },
  "clash-detection": { name: "Clash Detection", category: "BIM Tools", description: "Identifying and resolving design conflicts" },
};

router.post("/generate-use-case", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = generateUseCaseSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { skillId } = parseResult.data;
    const skill = skillInfo[skillId];

    if (!skill) {
      return res.status(400).json({ error: "Unknown skill" });
    }

    const prompt = `You are an expert AEC (Architecture, Engineering, Construction) industry professional. Generate a realistic use case scenario for assessing someone's ${skill.name} skills.

The scenario should:
1. Be based on real-world AEC project situations
2. Require practical application of ${skill.name} knowledge
3. Be solvable through written explanation (no files needed)
4. Test both technical knowledge and problem-solving ability

Respond with a JSON object containing:
{
  "id": "unique-id-string",
  "skill": "${skill.name}",
  "title": "Brief descriptive title",
  "scenario": "Detailed scenario description (2-3 paragraphs)",
  "context": "Additional context about the project/client/constraints",
  "expectedDeliverables": ["list", "of", "expected", "deliverables"],
  "evaluationCriteria": ["list", "of", "evaluation", "criteria"],
  "difficulty": "beginner" | "intermediate" | "advanced",
  "estimatedTime": "15-20 minutes"
}

Make the scenario engaging and relevant to current AEC industry practices in the MENA region.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const useCase = JSON.parse(content);
    res.json({ useCase });
  } catch (error: any) {
    console.error("Error generating use case:", error);
    res.status(500).json({ error: "Failed to generate use case", message: error.message });
  }
});

router.post("/evaluate-response", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = evaluateResponseSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { skillId, response: userResponse } = parseResult.data;
    const skill = skillInfo[skillId];

    if (!skill) {
      return res.status(400).json({ error: "Unknown skill" });
    }

    const prompt = `You are an expert AEC industry professional evaluating a candidate's response to a ${skill.name} skill assessment.

The candidate was asked to demonstrate their ${skill.name} expertise by responding to a practical scenario.

Their response:
"""
${userResponse}
"""

Evaluate the response and provide a JSON assessment:
{
  "skillId": "${skillId}",
  "skill": "${skill.name}",
  "score": 0.0-1.0 (decimal score),
  "confidenceLevel": "high" | "medium" | "low",
  "feedback": "Detailed feedback paragraph about their response",
  "strengths": ["list", "of", "specific", "strengths", "shown"],
  "improvements": ["list", "of", "areas", "for", "improvement"]
}

Evaluation criteria:
1. Technical accuracy and depth of knowledge
2. Practical problem-solving approach
3. Industry best practices awareness
4. Communication clarity
5. Consideration of real-world constraints

Be fair but thorough. A score of 0.7+ indicates strong proficiency, 0.5-0.7 is moderate, below 0.5 needs improvement.`;

    const aiResponse = await openai.chat.completions.create({
      model: "gpt-5.2",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });

    const content = aiResponse.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const result = JSON.parse(content);
    res.json({ result });
  } catch (error: any) {
    console.error("Error evaluating response:", error);
    res.status(500).json({ error: "Failed to evaluate response", message: error.message });
  }
});

router.post("/daleely/query", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const parseResult = daleelyQuerySchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: "Invalid input", details: parseResult.error.errors });
    }

    const { query, context } = parseResult.data;

    const systemPrompt = `You are Daleely, an AI assistant for employers on the daleel.ai platform - an AEC (Architecture, Engineering, Construction) talent matching platform in the MENA region.

Your capabilities:
1. **Explainability**: Explain AI matching scores, skill verifications, and cultural fit assessments
2. **Data Fetching**: Help employers understand candidate data, job posting performance, and pipeline metrics
3. **Dashboard Insights**: Provide insights about hiring trends, candidate pools, and market intelligence
4. **Recommendations**: Suggest actions to improve hiring outcomes

Current context:
- Platform: daleel.ai - AEC talent matching platform
- User type: Employer
- Current page: ${context?.currentPage || "Dashboard"}
${context?.selectedCandidates?.length ? `- Selected candidates: ${context.selectedCandidates.join(", ")}` : ""}
${context?.jobPostingId ? `- Active job posting: ${context.jobPostingId}` : ""}

Guidelines:
- Be concise but helpful
- Use AEC industry terminology appropriately
- Provide actionable insights when possible
- If you don't have specific data, explain what data would be needed
- Always maintain a professional, supportive tone
- When explaining AI decisions, be transparent about the matching criteria`;

    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: query }
      ],
      max_completion_tokens: 1000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    res.json({ 
      response: content,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error("Daleely query error:", error);
    res.status(500).json({ error: "Failed to process query", message: error.message });
  }
});

router.post("/daleely/explain-match", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { candidateId, jobId, matchScore, skillScores, culturalFit } = req.body;

    const prompt = `As Daleely, explain this AI matching result to an employer:

Candidate Match Details:
- Overall Match Score: ${matchScore}%
- Skill Scores: ${JSON.stringify(skillScores)}
- Cultural Fit Score: ${culturalFit}%

Provide a clear, concise explanation of:
1. Why this candidate was matched to this position
2. Their key strengths based on the scores
3. Any potential concerns or areas to explore in interviews
4. Recommended interview questions based on the profile

Keep the explanation professional and actionable.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      messages: [{ role: "user", content: prompt }],
      max_completion_tokens: 800,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    res.json({ 
      explanation: content,
      candidateId,
      jobId,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error("Daleely explain error:", error);
    res.status(500).json({ error: "Failed to generate explanation", message: error.message });
  }
});

router.get("/daleely/insights", async (req: Request, res: Response) => {
  try {
    const session = req.session as any;
    if (!session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const prompt = `As Daleely, provide 3-5 actionable insights for an AEC employer's hiring dashboard. 
    
Consider typical AEC hiring challenges in the MENA region:
- BIM skills shortage
- Competition for experienced engineers
- Cultural fit importance
- Project-based hiring needs

Return a JSON array of insights:
[
  {
    "title": "Brief insight title",
    "description": "1-2 sentence explanation",
    "action": "Recommended action",
    "priority": "high" | "medium" | "low",
    "icon": "trending" | "alert" | "tip" | "success"
  }
]`;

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
    res.json({ insights: parsed.insights || parsed });
  } catch (error: any) {
    console.error("Daleely insights error:", error);
    res.status(500).json({ error: "Failed to generate insights", message: error.message });
  }
});

export default router;
