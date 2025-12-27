import { storage } from "./storage";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");

export interface ActivityAnalysisResult {
  activityScore: number;
  profileCompleteness: number;
  engagementLevel: "high" | "medium" | "low" | "inactive";
  lastActivityDate: Date | null;
  connectionPointsAnalyzed: number;
  insights: {
    summary: string;
    strengths: string[];
    areas_for_improvement: string[];
    recent_activities: { type: string; date: string; description: string }[];
    linkedin_data?: {
      profile_strength: string;
      interests_extracted: string[];
      culture_indicators: string[];
    };
    github_data?: {
      coding_activity: string;
      tech_focus: string[];
      collaboration_level: string;
    };
    recommendations: string[];
  };
}

export async function analyzeTalentActivity(userId: string): Promise<ActivityAnalysisResult | null> {
  try {
    const user = await storage.getUserById(userId);
    if (!user || user.role !== "talent") {
      return null;
    }

    const profile = await storage.getProfileByUserId(userId);
    if (!profile) {
      return null;
    }

    const talentData = await storage.getTalentDataByProfileId(profile.id);
    const integrations = await storage.getAllUserIntegrations(userId);
    const syncEvents = await storage.getSyncEventsByUser(userId);
    const culturalAssessment = await storage.getCulturalAssessmentByUserId(userId);

    const linkedinIntegration = integrations.find(i => i.provider === "linkedin");
    const githubIntegration = integrations.find(i => i.provider === "github");
    const autodeskIntegration = integrations.find(i => i.provider === "autodesk");
    const googleCalendarIntegration = integrations.find(i => i.provider === "google_calendar");

    const careerTwin = talentData?.careerDigitalTwin || {};
    const profileCompleteness = calculateProfileCompleteness(careerTwin, talentData);

    const connectionPointsAnalyzed = integrations.filter(i => i.status === "connected").length;

    const recentActivities: { type: string; date: string; description: string }[] = [];
    let lastActivityDate: Date | null = null;
    
    // Only count activities within the last 30 days for scoring purposes
    const scoringWindowDays = 30;
    const scoringWindowStart = new Date(Date.now() - scoringWindowDays * 24 * 60 * 60 * 1000);

    for (const event of syncEvents.slice(0, 10)) {
      if (event.createdAt) {
        const eventDate = new Date(event.createdAt);
        // Track last activity regardless of scoring window
        if (lastActivityDate === null || eventDate.getTime() > lastActivityDate.getTime()) {
          lastActivityDate = eventDate;
        }
        // Only include in recentActivities if within scoring window
        if (eventDate >= scoringWindowStart) {
          recentActivities.push({
            type: event.source,
            date: eventDate.toISOString(),
            description: `${event.eventType} from ${event.source}`,
          });
        }
      }
    }

    if (talentData?.updatedAt) {
      const updateDate = new Date(talentData.updatedAt);
      if (lastActivityDate === null || updateDate.getTime() > lastActivityDate.getTime()) {
        lastActivityDate = updateDate;
      }
      // Only include profile update if within scoring window
      if (updateDate >= scoringWindowStart) {
        recentActivities.push({
          type: "profile",
          date: updateDate.toISOString(),
          description: "Profile or Career Digital Twin updated",
        });
      }
    }

    let linkedinData = undefined;
    if (linkedinIntegration?.providerData) {
      linkedinData = extractLinkedInInsights(linkedinIntegration.providerData);
    }

    let githubData = undefined;
    if (githubIntegration?.providerData) {
      githubData = extractGitHubInsights(githubIntegration.providerData);
    }

    const activityScore = calculateActivityScore(
      profileCompleteness,
      connectionPointsAnalyzed,
      recentActivities.length,
      lastActivityDate,
      culturalAssessment !== undefined
    );

    const engagementLevel = determineEngagementLevel(activityScore, lastActivityDate);

    const aiInsights = await generateAIInsights(
      careerTwin,
      linkedinData,
      githubData,
      profileCompleteness,
      activityScore,
      recentActivities
    );

    return {
      activityScore,
      profileCompleteness,
      engagementLevel,
      lastActivityDate,
      connectionPointsAnalyzed,
      insights: {
        summary: aiInsights.summary,
        strengths: aiInsights.strengths,
        areas_for_improvement: aiInsights.areas_for_improvement,
        recent_activities: recentActivities.slice(0, 5),
        linkedin_data: linkedinData,
        github_data: githubData,
        recommendations: aiInsights.recommendations,
      },
    };
  } catch (error) {
    console.error("Error analyzing talent activity:", error);
    return null;
  }
}

function calculateProfileCompleteness(careerTwin: any, talentData: any): number {
  let score = 0;
  const maxScore = 100;

  if (careerTwin.personal_info?.full_name) score += 10;
  if (careerTwin.personal_info?.location) score += 5;
  if (careerTwin.personal_info?.contact?.email) score += 5;

  if (careerTwin.professional_summary?.title) score += 10;
  if (careerTwin.professional_summary?.summary) score += 10;
  if (careerTwin.professional_summary?.years_of_experience) score += 5;
  if (careerTwin.professional_summary?.discipline) score += 10;

  if (careerTwin.skills?.technical_skills && Object.keys(careerTwin.skills.technical_skills).length > 0) score += 10;
  if (careerTwin.skills?.soft_skills && careerTwin.skills.soft_skills.length > 0) score += 5;

  if (careerTwin.projects && careerTwin.projects.length > 0) score += 10;
  if (careerTwin.certifications && careerTwin.certifications.length > 0) score += 5;

  if (talentData?.cvFileUrl) score += 5;
  if (careerTwin.assessment_scores?.cultural_fit) score += 10;

  return Math.min(score, maxScore);
}

function calculateActivityScore(
  profileCompleteness: number,
  connectionPoints: number,
  recentActivityCount: number,
  lastActivityDate: Date | null,
  hasCulturalAssessment: boolean
): number {
  let score = 0;

  score += profileCompleteness * 0.4;
  score += connectionPoints * 10;
  score += Math.min(recentActivityCount * 2, 10);

  if (lastActivityDate) {
    const daysSinceActivity = (Date.now() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceActivity < 7) score += 15;
    else if (daysSinceActivity < 14) score += 10;
    else if (daysSinceActivity < 30) score += 5;
  }

  if (hasCulturalAssessment) score += 10;

  return Math.min(Math.round(score), 100);
}

function determineEngagementLevel(activityScore: number, lastActivityDate: Date | null): "high" | "medium" | "low" | "inactive" {
  if (!lastActivityDate) return "inactive";

  const daysSinceActivity = (Date.now() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24);

  if (daysSinceActivity > 60) return "inactive";
  if (activityScore >= 70) return "high";
  if (activityScore >= 40) return "medium";
  return "low";
}

function extractLinkedInInsights(providerData: any): {
  profile_strength: string;
  interests_extracted: string[];
  culture_indicators: string[];
} {
  const profile = providerData.profile || {};
  
  const profileFields = [profile.fullName, profile.headline, profile.firstName, profile.lastName];
  const filledFields = profileFields.filter(f => f && f.length > 0).length;
  const profileStrength = filledFields >= 3 ? "Strong" : filledFields >= 2 ? "Moderate" : "Basic";

  const interestsExtracted: string[] = [];
  if (profile.headline) {
    const keywords = profile.headline.toLowerCase().split(/[\s,|]+/).filter((w: string) => w.length > 3);
    interestsExtracted.push(...keywords.slice(0, 5));
  }

  const cultureIndicators: string[] = [];
  if (profile.headline?.toLowerCase().includes("team")) cultureIndicators.push("Team-oriented");
  if (profile.headline?.toLowerCase().includes("lead")) cultureIndicators.push("Leadership-focused");
  if (profile.headline?.toLowerCase().includes("innovat")) cultureIndicators.push("Innovation-driven");
  if (profile.headline?.toLowerCase().includes("collaborat")) cultureIndicators.push("Collaborative");

  return {
    profile_strength: profileStrength,
    interests_extracted: interestsExtracted,
    culture_indicators: cultureIndicators,
  };
}

function extractGitHubInsights(providerData: any): {
  coding_activity: string;
  tech_focus: string[];
  collaboration_level: string;
} {
  const profile = providerData.profile || {};
  const repos = providerData.repos || [];
  const languages = providerData.languages || [];

  let codingActivity = "Low";
  if (repos.length > 20) codingActivity = "High";
  else if (repos.length > 5) codingActivity = "Moderate";

  const techFocus = languages.slice(0, 5);

  let collaborationLevel = "Individual";
  const avgForks = repos.reduce((sum: number, r: any) => sum + (r.forks || 0), 0) / Math.max(repos.length, 1);
  if (avgForks > 5) collaborationLevel = "High collaboration";
  else if (avgForks > 1) collaborationLevel = "Some collaboration";

  return {
    coding_activity: codingActivity,
    tech_focus: techFocus,
    collaboration_level: collaborationLevel,
  };
}

async function generateAIInsights(
  careerTwin: any,
  linkedinData: any,
  githubData: any,
  profileCompleteness: number,
  activityScore: number,
  recentActivities: any[]
): Promise<{
  summary: string;
  strengths: string[];
  areas_for_improvement: string[];
  recommendations: string[];
}> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

    const prompt = `Analyze this AEC (Architecture, Engineering, Construction) talent profile and provide insights.

Profile Data:
- Name: ${careerTwin.personal_info?.full_name || "Unknown"}
- Title: ${careerTwin.professional_summary?.title || "Not specified"}
- Discipline: ${careerTwin.professional_summary?.discipline || "Not specified"}
- Experience: ${careerTwin.professional_summary?.years_of_experience || 0} years
- Profile Completeness: ${profileCompleteness}%
- Activity Score: ${activityScore}%
- Recent Activities: ${recentActivities.length}
- LinkedIn Profile Strength: ${linkedinData?.profile_strength || "Not connected"}
- GitHub Activity: ${githubData?.coding_activity || "Not connected"}
- Technical Skills: ${JSON.stringify(careerTwin.skills?.technical_skills || {})}

Provide a JSON response with:
{
  "summary": "2-3 sentence summary of this talent's profile strength and engagement",
  "strengths": ["3-5 specific strengths"],
  "areas_for_improvement": ["2-3 areas to improve"],
  "recommendations": ["3-4 actionable recommendations"]
}

Focus on AEC industry relevance and practical advice.`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (error) {
    console.error("AI insights generation failed:", error);
  }

  return {
    summary: `This talent has a ${profileCompleteness >= 70 ? "well-developed" : "developing"} profile with ${activityScore >= 60 ? "good" : "moderate"} engagement.`,
    strengths: [
      "Active profile in the AEC industry",
      careerTwin.professional_summary?.discipline ? `Specialized in ${careerTwin.professional_summary.discipline}` : "Technical background",
    ],
    areas_for_improvement: [
      profileCompleteness < 70 ? "Complete more profile sections" : "Keep profile updated",
      "Connect more external platforms",
    ],
    recommendations: [
      "Complete the cultural assessment for better matching",
      "Upload recent project work samples",
      "Connect LinkedIn for professional network insights",
    ],
  };
}

export async function runDailyActivityAnalysis(): Promise<{ analyzed: number; errors: number }> {
  console.log("[Activity Analysis] Starting daily analysis...");
  
  let analyzed = 0;
  let errors = 0;

  try {
    const allTalentUsers = await storage.getAllTalentUsers();
    console.log(`[Activity Analysis] Found ${allTalentUsers.length} talent users to analyze`);

    for (const user of allTalentUsers) {
      try {
        const result = await analyzeTalentActivity(user.id);
        
        if (result) {
          await storage.createActivityInsight({
            userId: user.id,
            analysisDate: new Date(),
            activityScore: result.activityScore,
            profileCompleteness: result.profileCompleteness,
            engagementLevel: result.engagementLevel,
            lastActivityDate: result.lastActivityDate,
            connectionPointsAnalyzed: result.connectionPointsAnalyzed,
            insights: result.insights,
          });
          analyzed++;
          console.log(`[Activity Analysis] Analyzed user ${user.id}: Score ${result.activityScore}`);
        }
      } catch (userError) {
        console.error(`[Activity Analysis] Error analyzing user ${user.id}:`, userError);
        errors++;
      }
    }
  } catch (error) {
    console.error("[Activity Analysis] Fatal error:", error);
  }

  console.log(`[Activity Analysis] Completed. Analyzed: ${analyzed}, Errors: ${errors}`);
  return { analyzed, errors };
}

let analysisInterval: NodeJS.Timeout | null = null;

export function startDailyAnalysisScheduler(): void {
  if (analysisInterval) {
    console.log("[Activity Analysis] Scheduler already running");
    return;
  }

  console.log("[Activity Analysis] Starting daily scheduler");

  setTimeout(() => {
    runDailyActivityAnalysis().catch(console.error);
  }, 60000);

  analysisInterval = setInterval(() => {
    runDailyActivityAnalysis().catch(console.error);
  }, 24 * 60 * 60 * 1000);
}

export function stopDailyAnalysisScheduler(): void {
  if (analysisInterval) {
    clearInterval(analysisInterval);
    analysisInterval = null;
    console.log("[Activity Analysis] Scheduler stopped");
  }
}
