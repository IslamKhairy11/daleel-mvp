import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");

export interface CulturalAssessmentResult {
  work_personality: {
    conscientiousness: number;
    openness_to_change: number;
    stress_tolerance: number;
    collaboration: number;
    assertiveness: number;
  };
  work_style: {
    planning_orientation: number;
    execution_speed: number;
    detail_focus: number;
    ambiguity_tolerance: number;
  };
  team_behavior: {
    primary_team_role: string;
    leadership_initiative: number;
    ownership_level: number;
    collaboration_preference: string;
  };
  communication_style: {
    directness: number;
    feedback_receptiveness: number;
    conflict_response: string;
    stakeholder_management: number;
  };
  values_profile: {
    accountability: number;
    innovation: number;
    structure_preference: number;
    autonomy_need: number;
    hierarchy_tolerance: number;
    transparency: number;
  };
  pressure_profile: {
    risk_appetite: string;
    change_resilience: number;
    deadline_pressure_response: string;
  };
  motivation_drivers: {
    autonomy: number;
    mastery: number;
    purpose: number;
    recognition: number;
    compensation_sensitivity: number;
  };
  cultural_fit_vector: {
    work_discipline: number;
    team_compatibility: number;
    leadership_potential: number;
    culture_adaptability: number;
    pressure_resilience: number;
  };
}

export interface AssessmentQuestion {
  id: string;
  module: string;
  type: "likert" | "situational" | "choice";
  question: string;
  options?: { value: string | number; label: string }[];
}

export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  {
    id: "wp_1",
    module: "work_personality",
    type: "likert",
    question: "I consistently meet deadlines and deliver work on time, even under pressure.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "wp_2",
    module: "work_personality",
    type: "likert",
    question: "I am comfortable adapting to new tools, processes, or ways of working.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "wp_3",
    module: "work_personality",
    type: "situational",
    question: "When facing multiple competing deadlines, how do you typically respond?",
    options: [
      { value: "prioritize_calm", label: "I stay calm and prioritize tasks systematically" },
      { value: "seek_help", label: "I seek help from colleagues or managers" },
      { value: "work_extra", label: "I work extra hours to get everything done" },
      { value: "renegotiate", label: "I communicate early to renegotiate timelines" },
    ],
  },
  {
    id: "wp_4",
    module: "work_personality",
    type: "likert",
    question: "I prefer working in teams rather than working independently.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "wp_5",
    module: "work_personality",
    type: "likert",
    question: "I am comfortable voicing my opinions in meetings, even when they differ from others.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "ws_1",
    module: "work_style",
    type: "likert",
    question: "I prefer to plan my work in detail before starting any task.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "ws_2",
    module: "work_style",
    type: "situational",
    question: "When given a new project, which approach best describes you?",
    options: [
      { value: "dive_in", label: "I dive in quickly and iterate as I go" },
      { value: "analyze_first", label: "I analyze requirements thoroughly before starting" },
      { value: "prototype", label: "I create quick prototypes to test ideas" },
      { value: "consult", label: "I consult with stakeholders to clarify expectations first" },
    ],
  },
  {
    id: "ws_3",
    module: "work_style",
    type: "likert",
    question: "I pay close attention to small details in my work.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "ws_4",
    module: "work_style",
    type: "likert",
    question: "I am comfortable working on projects with unclear requirements or changing scope.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "tb_1",
    module: "team_behavior",
    type: "choice",
    question: "In a team setting, which role do you naturally gravitate towards?",
    options: [
      { value: "specialist_executor", label: "Specialist Executor - I focus on my area of expertise and deliver high-quality work" },
      { value: "coordinator", label: "Coordinator - I help organize the team and keep things on track" },
      { value: "problem_solver", label: "Problem Solver - I enjoy tackling complex challenges and finding solutions" },
      { value: "support_contributor", label: "Support Contributor - I help others succeed and fill gaps where needed" },
    ],
  },
  {
    id: "tb_2",
    module: "team_behavior",
    type: "likert",
    question: "I naturally take initiative to lead when a project lacks direction.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "tb_3",
    module: "team_behavior",
    type: "likert",
    question: "I take full ownership of my assigned tasks and their outcomes.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "tb_4",
    module: "team_behavior",
    type: "choice",
    question: "How do you prefer to collaborate on projects?",
    options: [
      { value: "cross_functional", label: "Cross-functional - I enjoy working with people from different disciplines" },
      { value: "discipline_focused", label: "Discipline-focused - I prefer working with specialists in my field" },
    ],
  },
  {
    id: "cs_1",
    module: "communication_style",
    type: "likert",
    question: "I prefer direct, straightforward communication over diplomatic approaches.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "cs_2",
    module: "communication_style",
    type: "likert",
    question: "I welcome constructive criticism and use it to improve my work.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "cs_3",
    module: "communication_style",
    type: "choice",
    question: "When there is a conflict or disagreement with a colleague, how do you typically respond?",
    options: [
      { value: "avoidant", label: "I tend to avoid confrontation and wait for things to resolve" },
      { value: "adaptive", label: "I adapt my approach depending on the situation and person" },
      { value: "problem_solving", label: "I address the issue directly and work towards a solution" },
    ],
  },
  {
    id: "cs_4",
    module: "communication_style",
    type: "likert",
    question: "I am comfortable managing relationships with multiple stakeholders simultaneously.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "vp_1",
    module: "values_profile",
    type: "likert",
    question: "I take responsibility for my mistakes and work to correct them.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "vp_2",
    module: "values_profile",
    type: "likert",
    question: "I actively seek out new and innovative approaches to solve problems.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "vp_3",
    module: "values_profile",
    type: "likert",
    question: "I prefer working in environments with clear rules and established procedures.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "vp_4",
    module: "values_profile",
    type: "likert",
    question: "I work best when I have the freedom to decide how to approach my tasks.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "vp_5",
    module: "values_profile",
    type: "likert",
    question: "I am comfortable working in organizations with clear hierarchical structures.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "vp_6",
    module: "values_profile",
    type: "likert",
    question: "I value open and transparent communication in the workplace.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "pp_1",
    module: "pressure_profile",
    type: "choice",
    question: "How would you describe your approach to risk in your work?",
    options: [
      { value: "low", label: "Low - I prefer safe, proven approaches" },
      { value: "moderate", label: "Moderate - I take calculated risks when appropriate" },
      { value: "high", label: "High - I embrace risk and see it as an opportunity" },
    ],
  },
  {
    id: "pp_2",
    module: "pressure_profile",
    type: "likert",
    question: "I adapt quickly when project requirements or priorities change unexpectedly.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "pp_3",
    module: "pressure_profile",
    type: "choice",
    question: "How do you typically respond to tight deadlines?",
    options: [
      { value: "focused", label: "Focused - I become more productive and focused under pressure" },
      { value: "reactive", label: "Reactive - I work hard but may feel stressed" },
      { value: "avoidant", label: "Avoidant - I find it difficult to perform under extreme time pressure" },
    ],
  },
  {
    id: "md_1",
    module: "motivation_drivers",
    type: "likert",
    question: "Having independence in how I do my work is very important to me.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "md_2",
    module: "motivation_drivers",
    type: "likert",
    question: "I am motivated by opportunities to develop and master new skills.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "md_3",
    module: "motivation_drivers",
    type: "likert",
    question: "Working on projects that have meaningful impact motivates me.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "md_4",
    module: "motivation_drivers",
    type: "likert",
    question: "Recognition for my contributions is important to my job satisfaction.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
  {
    id: "md_5",
    module: "motivation_drivers",
    type: "likert",
    question: "Financial compensation is a primary factor in my career decisions.",
    options: [
      { value: 1, label: "Strongly Disagree" },
      { value: 2, label: "Disagree" },
      { value: 3, label: "Neutral" },
      { value: 4, label: "Agree" },
      { value: 5, label: "Strongly Agree" },
    ],
  },
];

function normalizeScore(likertScore: number): number {
  return Math.round(((likertScore - 1) / 4) * 100) / 100;
}

export async function evaluateAssessmentWithAI(
  responses: { questionId: string; answer: number | string }[]
): Promise<CulturalAssessmentResult> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const questionsWithResponses = responses.map((r) => {
    const question = ASSESSMENT_QUESTIONS.find((q) => q.id === r.questionId);
    return {
      questionId: r.questionId,
      module: question?.module,
      question: question?.question,
      answer: r.answer,
      answerLabel:
        question?.options?.find((o) => o.value === r.answer)?.label || r.answer,
    };
  });

  const prompt = `You are a certified HR psychologist and talent acquisition expert specializing in the Architecture, Engineering, and Construction (AEC) industry.
Your task is to analyze the following assessment responses and generate a structured cultural and work personality profile.

ASSESSMENT RESPONSES:
${JSON.stringify(questionsWithResponses, null, 2)}

SCORING RULES:
- All numerical scores must be normalized to range 0.00 – 1.00
- Use deterministic scoring based on the responses
- Do not rank or judge the candidate
- Output JSON only

OUTPUT THE FOLLOWING JSON STRUCTURE (no markdown, just pure JSON):
{
  "work_personality": {
    "conscientiousness": 0.00,
    "openness_to_change": 0.00,
    "stress_tolerance": 0.00,
    "collaboration": 0.00,
    "assertiveness": 0.00
  },
  "work_style": {
    "planning_orientation": 0.00,
    "execution_speed": 0.00,
    "detail_focus": 0.00,
    "ambiguity_tolerance": 0.00
  },
  "team_behavior": {
    "primary_team_role": "Specialist Executor | Coordinator | Problem Solver | Support Contributor",
    "leadership_initiative": 0.00,
    "ownership_level": 0.00,
    "collaboration_preference": "cross-functional | discipline-focused"
  },
  "communication_style": {
    "directness": 0.00,
    "feedback_receptiveness": 0.00,
    "conflict_response": "avoidant | adaptive | problem-solving",
    "stakeholder_management": 0.00
  },
  "values_profile": {
    "accountability": 0.00,
    "innovation": 0.00,
    "structure_preference": 0.00,
    "autonomy_need": 0.00,
    "hierarchy_tolerance": 0.00,
    "transparency": 0.00
  },
  "pressure_profile": {
    "risk_appetite": "low | moderate | high",
    "change_resilience": 0.00,
    "deadline_pressure_response": "focused | reactive | avoidant"
  },
  "motivation_drivers": {
    "autonomy": 0.00,
    "mastery": 0.00,
    "purpose": 0.00,
    "recognition": 0.00,
    "compensation_sensitivity": 0.00
  },
  "cultural_fit_vector": {
    "work_discipline": 0.00,
    "team_compatibility": 0.00,
    "leadership_potential": 0.00,
    "culture_adaptability": 0.00,
    "pressure_resilience": 0.00
  }
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in AI response");
    }
    
    const parsed = JSON.parse(jsonMatch[0]) as CulturalAssessmentResult;
    return parsed;
  } catch (error) {
    console.error("AI evaluation failed, using fallback scoring:", error);
    return generateFallbackScores(responses);
  }
}

function generateFallbackScores(
  responses: { questionId: string; answer: number | string }[]
): CulturalAssessmentResult {
  const getAvgByModule = (module: string): number => {
    const moduleResponses = responses.filter((r) => {
      const q = ASSESSMENT_QUESTIONS.find((q) => q.id === r.questionId);
      return q?.module === module && typeof r.answer === "number";
    });
    if (moduleResponses.length === 0) return 0.5;
    const sum = moduleResponses.reduce((acc, r) => acc + normalizeScore(r.answer as number), 0);
    return Math.round((sum / moduleResponses.length) * 100) / 100;
  };

  const getChoice = (questionId: string, defaultVal: string): string => {
    const resp = responses.find((r) => r.questionId === questionId);
    return (resp?.answer as string) || defaultVal;
  };

  const wpAvg = getAvgByModule("work_personality");
  const wsAvg = getAvgByModule("work_style");
  const tbAvg = getAvgByModule("team_behavior");
  const csAvg = getAvgByModule("communication_style");
  const vpAvg = getAvgByModule("values_profile");
  const ppAvg = getAvgByModule("pressure_profile");
  const mdAvg = getAvgByModule("motivation_drivers");

  return {
    work_personality: {
      conscientiousness: wpAvg,
      openness_to_change: wpAvg,
      stress_tolerance: wpAvg,
      collaboration: wpAvg,
      assertiveness: wpAvg,
    },
    work_style: {
      planning_orientation: wsAvg,
      execution_speed: wsAvg,
      detail_focus: wsAvg,
      ambiguity_tolerance: wsAvg,
    },
    team_behavior: {
      primary_team_role: getChoice("tb_1", "Specialist Executor"),
      leadership_initiative: tbAvg,
      ownership_level: tbAvg,
      collaboration_preference: getChoice("tb_4", "cross_functional"),
    },
    communication_style: {
      directness: csAvg,
      feedback_receptiveness: csAvg,
      conflict_response: getChoice("cs_3", "adaptive"),
      stakeholder_management: csAvg,
    },
    values_profile: {
      accountability: vpAvg,
      innovation: vpAvg,
      structure_preference: vpAvg,
      autonomy_need: vpAvg,
      hierarchy_tolerance: vpAvg,
      transparency: vpAvg,
    },
    pressure_profile: {
      risk_appetite: getChoice("pp_1", "moderate"),
      change_resilience: ppAvg,
      deadline_pressure_response: getChoice("pp_3", "focused"),
    },
    motivation_drivers: {
      autonomy: mdAvg,
      mastery: mdAvg,
      purpose: mdAvg,
      recognition: mdAvg,
      compensation_sensitivity: mdAvg,
    },
    cultural_fit_vector: {
      work_discipline: Math.round((wpAvg * 0.4 + wsAvg * 0.6) * 100) / 100,
      team_compatibility: Math.round((tbAvg * 0.5 + csAvg * 0.5) * 100) / 100,
      leadership_potential: Math.round(tbAvg * 100) / 100,
      culture_adaptability: Math.round((vpAvg * 0.5 + wpAvg * 0.5) * 100) / 100,
      pressure_resilience: Math.round(ppAvg * 100) / 100,
    },
  };
}
