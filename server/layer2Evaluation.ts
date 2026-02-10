import OpenAI from "openai";
import type { Candidate, Campaign } from "@shared/schema";

const openai = new OpenAI();

export async function generateLayer2Scenarios(
  candidate: Candidate,
  campaign: Campaign
): Promise<Array<{ id: string; question: string; context: string }>> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an AEC technical assessment designer. Generate 3 practical scenario-based questions for evaluating a ${campaign.discipline} engineer candidate. Each scenario should test:
1. Practical reasoning and problem-solving
2. Decision sequencing under constraints
3. Risk awareness and mitigation

The scenarios should be realistic, specific to AEC, and answerable in 2-3 paragraphs each. Return valid JSON:
{
  "scenarios": [
    { "id": "s1", "question": "...", "context": "Brief context for the evaluator" },
    { "id": "s2", "question": "...", "context": "..." },
    { "id": "s3", "question": "...", "context": "..." }
  ]
}`
      },
      {
        role: "user",
        content: `Campaign: ${campaign.title}
Discipline: ${campaign.discipline}
Location: ${campaign.location || 'MENA region'}
Candidate experience: ${candidate.intakeResponses?.yearsExperience || 'Unknown'} years
Candidate tools: ${candidate.intakeResponses?.toolsUsed?.join(', ') || 'Unknown'}
Candidate project types: ${candidate.intakeResponses?.projectTypes?.join(', ') || 'Unknown'}
Current role: ${candidate.intakeResponses?.currentRole || candidate.parsedCv?.lastPosition || 'Unknown'}`
      }
    ],
    response_format: { type: "json_object" },
    temperature: 0.7,
  });

  const result = JSON.parse(response.choices[0].message.content || '{"scenarios":[]}');
  return result.scenarios || [];
}

export async function evaluateLayer2Response(
  candidate: Candidate,
  campaign: Campaign,
  responses: Array<{ questionId: string; question: string; answer: string }>
): Promise<{
  scenarios: Array<{ question: string; answer: string; score: number }>;
  report: {
    strengths: string[];
    weaknesses: string[];
    interviewFocusAreas: string[];
    redFlags: string[];
  };
  overallScore: number;
  completedAt: string;
}> {
  const responseSummary = responses.map((r, i) => 
    `Scenario ${i + 1}: ${r.question}\nAnswer: ${r.answer}`
  ).join('\n\n');

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an AEC technical evaluator. Assess the candidate's responses to scenario questions. Score each response 0-100. Provide a structured report. Return valid JSON:
{
  "scenarioScores": [number, number, number],
  "strengths": ["string"],
  "weaknesses": ["string"],
  "interviewFocusAreas": ["string - topics to probe in interview"],
  "redFlags": ["string - if any, otherwise empty array"]
}`
      },
      {
        role: "user",
        content: `Candidate: ${candidate.fullName}
Discipline: ${campaign.discipline}
Experience: ${candidate.intakeResponses?.yearsExperience || 'Unknown'} years

Responses:
${responseSummary}`
      }
    ],
    response_format: { type: "json_object" },
    temperature: 0.3,
  });

  const result = JSON.parse(response.choices[0].message.content || '{}');

  const scenarios = responses.map((r, i) => ({
    question: r.question,
    answer: r.answer,
    score: (result.scenarioScores || [])[i] || 50,
  }));

  const overallScore = Math.round(
    scenarios.reduce((sum, s) => sum + s.score, 0) / scenarios.length
  );

  return {
    scenarios,
    report: {
      strengths: result.strengths || [],
      weaknesses: result.weaknesses || [],
      interviewFocusAreas: result.interviewFocusAreas || [],
      redFlags: result.redFlags || [],
    },
    overallScore,
    completedAt: new Date().toISOString(),
  };
}
