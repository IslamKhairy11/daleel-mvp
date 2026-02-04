import OpenAI from "openai";
import { db } from "./storage";
import { evidenceArtifacts, evaluationResults, cdtSkillSignals, InsertEvaluationResult } from "@shared/schema";
import { eq } from "drizzle-orm";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export interface EvaluationCriterion {
  criterion: string;
  score: number;
  feedback: string;
}

export interface EvaluationOutcome {
  skillName: string;
  overallScore: number;
  criteriaScores: EvaluationCriterion[];
  strengths: string[];
  improvements: string[];
  confidenceLevel: "low" | "medium" | "high";
  evaluationNotes: string;
}

interface EvaluationRubric {
  criteria: string;
  weight: number;
  scoringGuide: { score: number; description: string }[];
}

export async function evaluateTextResponse(
  response: string,
  skillName: string,
  context: string,
  rubric: EvaluationRubric[]
): Promise<EvaluationOutcome> {
  const rubricText = rubric.map(r => 
    `- ${r.criteria} (weight: ${r.weight * 100}%): ${r.scoringGuide.map(g => `Score ${g.score}: ${g.description}`).join("; ")}`
  ).join("\n");

  const prompt = `You are an expert evaluator assessing a candidate's response to a professional scenario.

SKILL BEING ASSESSED: ${skillName}

CONTEXT/SCENARIO:
${context}

CANDIDATE'S RESPONSE:
${response}

EVALUATION RUBRIC:
${rubricText}

Evaluate the response against each criterion in the rubric. Be fair but thorough.

Consider:
- Does the response demonstrate real understanding or just surface-level knowledge?
- Are the proposed actions practical and feasible?
- Does the response show appropriate judgment for the role level?
- Is the response well-structured and clearly communicated?

Respond with JSON:
{
  "criteriaScores": [
    {
      "criterion": "Criterion name from rubric",
      "score": 0.8,
      "feedback": "Specific feedback about this criterion"
    }
  ],
  "strengths": ["2-3 specific strengths shown in the response"],
  "improvements": ["2-3 specific areas for improvement"],
  "confidenceLevel": "low|medium|high",
  "evaluationNotes": "Brief overall assessment (2-3 sentences)"
}

Score each criterion from 0.0 to 1.0.
Confidence level: high if response clearly demonstrates skill, low if ambiguous or surface-level.`;

  const aiResponse = await openai.chat.completions.create({
    model: "gpt-5.2",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const content = aiResponse.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from AI");
  }

  const evaluation = JSON.parse(content);
  
  const weightedScore = evaluation.criteriaScores.reduce((sum: number, cs: EvaluationCriterion, i: number) => {
    const weight = rubric[i]?.weight || (1 / rubric.length);
    return sum + (cs.score * weight);
  }, 0);

  return {
    skillName,
    overallScore: Math.round(weightedScore * 100) / 100,
    criteriaScores: evaluation.criteriaScores,
    strengths: evaluation.strengths,
    improvements: evaluation.improvements,
    confidenceLevel: evaluation.confidenceLevel,
    evaluationNotes: evaluation.evaluationNotes
  };
}

export async function evaluateArtifact(
  artifactDescription: string,
  fileType: string,
  skillName: string,
  context: string
): Promise<EvaluationOutcome> {
  const prompt = `You are an expert evaluator assessing a professional artifact/work sample.

SKILL BEING ASSESSED: ${skillName}

CONTEXT:
${context}

ARTIFACT DESCRIPTION:
Type: ${fileType}
Description: ${artifactDescription}

Since we cannot directly analyze the file, evaluate based on:
1. Appropriateness of the artifact type for demonstrating this skill
2. Completeness implied by the description
3. Relevance to the skill being assessed

This is a preliminary evaluation. The actual artifact should be reviewed by a human expert.

Respond with JSON:
{
  "criteriaScores": [
    {"criterion": "Relevance to skill", "score": 0.8, "feedback": "Assessment of relevance"},
    {"criterion": "Appropriateness of evidence type", "score": 0.7, "feedback": "Assessment of evidence type"},
    {"criterion": "Completeness", "score": 0.6, "feedback": "Assessment based on description"}
  ],
  "strengths": ["Potential strengths based on artifact description"],
  "improvements": ["Areas that need human verification"],
  "confidenceLevel": "low|medium",
  "evaluationNotes": "Note that this is a preliminary evaluation pending human review"
}`;

  const aiResponse = await openai.chat.completions.create({
    model: "gpt-5.2",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const content = aiResponse.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from AI");
  }

  const evaluation = JSON.parse(content);
  
  const avgScore = evaluation.criteriaScores.reduce((sum: number, cs: EvaluationCriterion) => sum + cs.score, 0) / evaluation.criteriaScores.length;

  return {
    skillName,
    overallScore: Math.round(avgScore * 100) / 100,
    criteriaScores: evaluation.criteriaScores,
    strengths: evaluation.strengths,
    improvements: evaluation.improvements,
    confidenceLevel: evaluation.confidenceLevel,
    evaluationNotes: evaluation.evaluationNotes
  };
}

export async function evaluateExternalLink(
  url: string,
  linkType: string,
  description: string,
  skillName: string
): Promise<EvaluationOutcome> {
  const linkTypeContext: Record<string, string> = {
    github: "GitHub repository - look for code quality, contribution patterns, project complexity",
    behance: "Behance portfolio - look for design quality, creativity, professional presentation",
    dribbble: "Dribbble shots - look for visual design skills, UI/UX understanding",
    linkedin: "LinkedIn profile - look for career progression, endorsements, recommendations",
    portfolio: "Personal portfolio - look for breadth of work, presentation quality",
    drive: "Shared documents - look for documentation quality, organization",
    other: "External link - evaluate based on content type and relevance"
  };

  const prompt = `You are evaluating an external link submitted as evidence for a professional skill.

SKILL BEING ASSESSED: ${skillName}

LINK DETAILS:
URL: ${url}
Type: ${linkType}
Candidate's Description: ${description}

CONTEXT FOR ${linkType.toUpperCase()}:
${linkTypeContext[linkType] || linkTypeContext.other}

Evaluate the appropriateness and likely value of this evidence. Since we cannot crawl the URL, base evaluation on:
1. URL pattern and domain reputation
2. Candidate's description quality
3. Relevance to the skill being assessed
4. Professionalism of link type choice

Respond with JSON:
{
  "criteriaScores": [
    {"criterion": "Evidence relevance", "score": 0.7, "feedback": "Assessment"},
    {"criterion": "Link quality indicator", "score": 0.6, "feedback": "Assessment based on URL/description"},
    {"criterion": "Self-description quality", "score": 0.8, "feedback": "Assessment of how well they described the evidence"}
  ],
  "strengths": ["Positive indicators from the submission"],
  "improvements": ["Suggestions for stronger evidence presentation"],
  "confidenceLevel": "low",
  "evaluationNotes": "Preliminary evaluation - actual content should be verified"
}`;

  const aiResponse = await openai.chat.completions.create({
    model: "gpt-5.2",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const content = aiResponse.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from AI");
  }

  const evaluation = JSON.parse(content);
  const avgScore = evaluation.criteriaScores.reduce((sum: number, cs: EvaluationCriterion) => sum + cs.score, 0) / evaluation.criteriaScores.length;

  return {
    skillName,
    overallScore: Math.round(avgScore * 100) / 100,
    criteriaScores: evaluation.criteriaScores,
    strengths: evaluation.strengths,
    improvements: evaluation.improvements,
    confidenceLevel: "low",
    evaluationNotes: evaluation.evaluationNotes
  };
}

export async function saveEvaluationResult(
  evidenceArtifactId: string,
  userId: string,
  evaluation: EvaluationOutcome
): Promise<string> {
  const [result] = await db
    .insert(evaluationResults)
    .values({
      evidenceArtifactId,
      userId,
      skillName: evaluation.skillName,
      overallScore: evaluation.overallScore,
      criteriaScores: evaluation.criteriaScores,
      strengths: evaluation.strengths,
      improvements: evaluation.improvements,
      evaluationNotes: evaluation.evaluationNotes,
      confidenceLevel: evaluation.confidenceLevel,
      evaluatedBy: "hybrid"
    })
    .returning();

  await db
    .update(evidenceArtifacts)
    .set({ status: "evaluated" })
    .where(eq(evidenceArtifacts.id, evidenceArtifactId));

  return result.id;
}
