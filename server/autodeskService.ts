import { storage } from "./storage";
import { GoogleGenerativeAI } from "@google/generative-ai";

const AUTODESK_API_BASE = "https://developer.api.autodesk.com";

export interface AutodeskHub {
  id: string;
  name: string;
  region?: string;
  attributes?: {
    name?: string;
    region?: string;
  };
}

export interface AutodeskProject {
  id: string;
  name: string;
  hubId: string;
  type?: string;
  attributes?: {
    name?: string;
  };
}

export interface AutodeskUserProfile {
  name?: string;
  email?: string;
  autodeskId?: string;
}

export interface AutodeskRawData {
  hubs: AutodeskHub[];
  projects: AutodeskProject[];
  userProfile?: AutodeskUserProfile;
}

export interface AutodeskCareerSignalsData {
  revit_experience: "beginner" | "intermediate" | "advanced" | "expert";
  project_scale: "small" | "medium" | "large" | "enterprise";
  tool_consistency: "low" | "medium" | "high";
  collaboration_level: string;
  bim_coordination: string;
  model_complexity: string;
  team_size_indicator: string;
  activity_frequency: string;
  software_proficiency: { software: string; level: string }[];
}

async function getValidAccessToken(userId: string): Promise<string | null> {
  const integration = await storage.getUserIntegration(userId, "autodesk");
  
  if (!integration || !integration.accessToken) {
    return null;
  }
  
  const isExpired = integration.tokenExpiresAt && new Date(integration.tokenExpiresAt) < new Date();
  
  if (!isExpired) {
    return integration.accessToken;
  }
  
  if (!integration.refreshToken) {
    await storage.updateUserIntegration(userId, "autodesk", { status: "expired" });
    return null;
  }
  
  const clientId = process.env.AUTODESK_CLIENT_ID;
  const clientSecret = process.env.AUTODESK_CLIENT_SECRET;
  
  if (!clientId || !clientSecret) {
    return null;
  }
  
  try {
    const response = await fetch(`${AUTODESK_API_BASE}/authentication/v2/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: integration.refreshToken,
        grant_type: "refresh_token",
      }),
    });
    
    if (!response.ok) {
      console.error("Autodesk token refresh failed:", await response.text());
      await storage.updateUserIntegration(userId, "autodesk", { status: "expired" });
      return null;
    }
    
    const data = await response.json();
    const newExpiresAt = data.expires_in 
      ? new Date(Date.now() + data.expires_in * 1000) 
      : null;
    
    await storage.updateUserIntegration(userId, "autodesk", {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || integration.refreshToken,
      tokenExpiresAt: newExpiresAt,
      status: "connected",
    });
    
    return data.access_token;
  } catch (error) {
    console.error("Autodesk token refresh error:", error);
    await storage.updateUserIntegration(userId, "autodesk", { status: "expired" });
    return null;
  }
}

async function fetchAutodeskAPI(accessToken: string, endpoint: string): Promise<any> {
  console.log(`[Autodesk API] Fetching: ${endpoint}`);
  
  const response = await fetch(`${AUTODESK_API_BASE}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });
  
  const responseText = await response.text();
  console.log(`[Autodesk API] Response status: ${response.status} for ${endpoint}`);
  
  if (!response.ok) {
    console.error(`[Autodesk API] Error response: ${responseText}`);
    throw new Error(`Autodesk API error: ${response.status} ${responseText}`);
  }
  
  try {
    const data = JSON.parse(responseText);
    console.log(`[Autodesk API] Response data keys: ${Object.keys(data).join(', ')}`);
    if (data.data) {
      console.log(`[Autodesk API] Data array length: ${data.data.length}`);
    }
    return data;
  } catch (e) {
    console.error(`[Autodesk API] Failed to parse response: ${responseText}`);
    throw new Error(`Failed to parse Autodesk API response`);
  }
}

export async function fetchAutodeskHubs(accessToken: string): Promise<AutodeskHub[]> {
  try {
    console.log("[Autodesk] Fetching hubs...");
    const data = await fetchAutodeskAPI(accessToken, "/project/v1/hubs");
    
    if (!data.data || data.data.length === 0) {
      console.log("[Autodesk] No hubs found in response. Full response:", JSON.stringify(data, null, 2));
      
      if (data.jsonapi) {
        console.log("[Autodesk] Response appears to be valid JSON:API format but empty");
      }
      if (data.errors) {
        console.error("[Autodesk] API returned errors:", JSON.stringify(data.errors, null, 2));
      }
    }
    
    const hubs = (data.data || []).map((hub: any) => ({
      id: hub.id,
      name: hub.attributes?.name || hub.id,
      region: hub.attributes?.region,
    }));
    
    console.log(`[Autodesk] Found ${hubs.length} hubs:`, hubs.map((h: any) => h.name).join(', '));
    return hubs;
  } catch (error: any) {
    console.error("[Autodesk] Error fetching hubs:", error.message);
    console.error("[Autodesk] Full error:", error);
    return [];
  }
}

export async function fetchAutodeskProjects(accessToken: string, hubId: string): Promise<AutodeskProject[]> {
  try {
    console.log(`[Autodesk] Fetching projects for hub: ${hubId}`);
    const data = await fetchAutodeskAPI(accessToken, `/project/v1/hubs/${hubId}/projects`);
    
    const projects = (data.data || []).map((project: any) => ({
      id: project.id,
      name: project.attributes?.name || project.id,
      hubId: hubId,
      type: project.attributes?.extension?.type,
    }));
    
    console.log(`[Autodesk] Found ${projects.length} projects in hub ${hubId}`);
    return projects;
  } catch (error: any) {
    console.error(`[Autodesk] Error fetching projects for hub ${hubId}:`, error.message);
    return [];
  }
}

export async function fetchAutodeskUserProfile(accessToken: string): Promise<AutodeskUserProfile | null> {
  try {
    const data = await fetchAutodeskAPI(accessToken, "/userprofile/v1/users/@me");
    return {
      name: data.firstName && data.lastName ? `${data.firstName} ${data.lastName}` : data.userName,
      email: data.emailId,
      autodeskId: data.userId,
    };
  } catch (error) {
    console.error("Error fetching Autodesk user profile:", error);
    return null;
  }
}

export async function syncAutodeskData(userId: string): Promise<AutodeskRawData | null> {
  console.log(`[Autodesk Sync] Starting sync for user: ${userId}`);
  
  const accessToken = await getValidAccessToken(userId);
  
  if (!accessToken) {
    console.error("[Autodesk Sync] No valid access token available");
    throw new Error("No valid Autodesk access token available. Please reconnect your Autodesk account.");
  }
  
  console.log("[Autodesk Sync] Got valid access token, fetching data...");
  
  const userProfile = await fetchAutodeskUserProfile(accessToken);
  console.log("[Autodesk Sync] User profile:", userProfile?.name || "Unknown");
  
  const hubs = await fetchAutodeskHubs(accessToken);
  console.log(`[Autodesk Sync] Fetched ${hubs.length} hubs`);
  
  const allProjects: AutodeskProject[] = [];
  for (const hub of hubs) {
    console.log(`[Autodesk Sync] Fetching projects for hub: ${hub.name} (${hub.id})`);
    const projects = await fetchAutodeskProjects(accessToken, hub.id);
    allProjects.push(...projects);
  }
  
  console.log(`[Autodesk Sync] Total projects fetched: ${allProjects.length}`);
  
  await storage.updateUserIntegration(userId, "autodesk", {
    lastSyncAt: new Date(),
    providerData: {
      profile: userProfile,
      hubs: hubs,
      projects: allProjects,
    },
  });
  
  console.log("[Autodesk Sync] Data saved to database");
  
  return {
    hubs,
    projects: allProjects,
    userProfile: userProfile || undefined,
  };
}

export function extractCareerSignals(rawData: AutodeskRawData): AutodeskCareerSignalsData {
  const hubsCount = rawData.hubs.length;
  const projectsCount = rawData.projects.length;
  
  let revitExperience: "beginner" | "intermediate" | "advanced" | "expert" = "beginner";
  if (projectsCount >= 50) revitExperience = "expert";
  else if (projectsCount >= 20) revitExperience = "advanced";
  else if (projectsCount >= 5) revitExperience = "intermediate";
  
  let projectScale: "small" | "medium" | "large" | "enterprise" = "small";
  if (hubsCount >= 5) projectScale = "enterprise";
  else if (hubsCount >= 3) projectScale = "large";
  else if (hubsCount >= 2) projectScale = "medium";
  
  let toolConsistency: "low" | "medium" | "high" = "low";
  if (projectsCount > 0 && hubsCount > 0) {
    const avgProjectsPerHub = projectsCount / hubsCount;
    if (avgProjectsPerHub >= 10) toolConsistency = "high";
    else if (avgProjectsPerHub >= 5) toolConsistency = "medium";
  }
  
  let collaborationLevel = "individual";
  if (hubsCount >= 3) collaborationLevel = "enterprise_wide";
  else if (hubsCount >= 2) collaborationLevel = "cross_team";
  else if (projectsCount >= 5) collaborationLevel = "team_based";
  
  let bimCoordination = "basic";
  if (projectsCount >= 30) bimCoordination = "advanced";
  else if (projectsCount >= 10) bimCoordination = "intermediate";
  
  let modelComplexity = "simple";
  if (projectsCount >= 20) modelComplexity = "complex";
  else if (projectsCount >= 10) modelComplexity = "moderate";
  
  let teamSizeIndicator = "solo";
  if (hubsCount >= 3) teamSizeIndicator = "large_organization";
  else if (hubsCount >= 2) teamSizeIndicator = "multi_team";
  else if (projectsCount >= 10) teamSizeIndicator = "small_team";
  
  let activityFrequency = "occasional";
  if (projectsCount >= 30) activityFrequency = "very_active";
  else if (projectsCount >= 15) activityFrequency = "active";
  else if (projectsCount >= 5) activityFrequency = "regular";
  
  const softwareProficiency = [
    { software: "Autodesk Platform", level: projectsCount >= 20 ? "Advanced" : projectsCount >= 5 ? "Intermediate" : "Beginner" },
    { software: "BIM 360/ACC", level: hubsCount >= 2 ? "Advanced" : hubsCount >= 1 ? "Intermediate" : "Beginner" },
  ];
  
  return {
    revit_experience: revitExperience,
    project_scale: projectScale,
    tool_consistency: toolConsistency,
    collaboration_level: collaborationLevel,
    bim_coordination: bimCoordination,
    model_complexity: modelComplexity,
    team_size_indicator: teamSizeIndicator,
    activity_frequency: activityFrequency,
    software_proficiency: softwareProficiency,
  };
}

export function determineBIMMaturityLevel(signals: AutodeskCareerSignalsData): "level_1" | "level_2" | "level_3" | "level_4" | "level_5" {
  let score = 0;
  
  const experienceScores = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
  score += experienceScores[signals.revit_experience];
  
  const scaleScores = { small: 1, medium: 2, large: 3, enterprise: 4 };
  score += scaleScores[signals.project_scale];
  
  const consistencyScores = { low: 1, medium: 2, high: 3 };
  score += consistencyScores[signals.tool_consistency];
  
  const collaborationScores: Record<string, number> = { individual: 1, team_based: 2, cross_team: 3, enterprise_wide: 4 };
  score += collaborationScores[signals.collaboration_level] || 1;
  
  const bimScores: Record<string, number> = { basic: 1, intermediate: 2, advanced: 3 };
  score += bimScores[signals.bim_coordination] || 1;
  
  if (score >= 18) return "level_5";
  if (score >= 14) return "level_4";
  if (score >= 10) return "level_3";
  if (score >= 6) return "level_2";
  return "level_1";
}

export async function analyzeWithLLM(signals: AutodeskCareerSignalsData, bimMaturityLevel: string): Promise<{
  bimMaturityAssessment: string;
  strengths: string[];
  developmentAreas: string[];
  recommendedRoles: string[];
  industryFit: string[];
}> {
  const apiKey = process.env.GOOGLE_API_KEY;
  
  if (!apiKey) {
    return getDefaultLLMAnalysis(signals, bimMaturityLevel);
  }
  
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
    
    const prompt = `Based on verified Autodesk activity, evaluate BIM maturity level.

Career Signals (extracted features, NOT raw data):
- Revit Experience: ${signals.revit_experience}
- Project Scale: ${signals.project_scale}
- Tool Consistency: ${signals.tool_consistency}
- Collaboration Level: ${signals.collaboration_level}
- BIM Coordination: ${signals.bim_coordination}
- Model Complexity: ${signals.model_complexity}
- Team Size Indicator: ${signals.team_size_indicator}
- Activity Frequency: ${signals.activity_frequency}
- Software Proficiency: ${signals.software_proficiency.map(s => `${s.software}: ${s.level}`).join(", ")}
- Calculated BIM Maturity Level: ${bimMaturityLevel}

Provide a JSON response with:
{
  "bimMaturityAssessment": "A 2-3 sentence assessment of the candidate's BIM maturity based on verified Autodesk activity",
  "strengths": ["list", "of", "key", "strengths"],
  "developmentAreas": ["areas", "for", "growth"],
  "recommendedRoles": ["BIM Manager", "Senior BIM Coordinator", etc.],
  "industryFit": ["sectors", "they", "would", "excel", "in"]
}

IMPORTANT: Base your analysis ONLY on the extracted features provided. Do not make assumptions beyond what the data shows.`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    return getDefaultLLMAnalysis(signals, bimMaturityLevel);
  } catch (error) {
    console.error("LLM analysis error:", error);
    return getDefaultLLMAnalysis(signals, bimMaturityLevel);
  }
}

function getDefaultLLMAnalysis(signals: AutodeskCareerSignalsData, bimMaturityLevel: string) {
  const levelDescriptions: Record<string, string> = {
    level_1: "Basic BIM adoption with foundational experience in Autodesk tools.",
    level_2: "Developing BIM skills with growing proficiency in project collaboration.",
    level_3: "Competent BIM practitioner with solid experience across multiple projects.",
    level_4: "Advanced BIM professional demonstrating consistent high-quality work.",
    level_5: "Expert-level BIM maturity with enterprise-scale experience.",
  };
  
  const rolesByLevel: Record<string, string[]> = {
    level_1: ["BIM Technician", "CAD Operator", "Junior BIM Modeler"],
    level_2: ["BIM Modeler", "BIM Coordinator Assistant", "Design Technician"],
    level_3: ["BIM Coordinator", "Project BIM Lead", "Senior BIM Modeler"],
    level_4: ["Senior BIM Coordinator", "BIM Lead", "Digital Construction Specialist"],
    level_5: ["BIM Manager", "Digital Delivery Director", "Head of BIM"],
  };
  
  return {
    bimMaturityAssessment: levelDescriptions[bimMaturityLevel] || "BIM maturity assessment pending additional data.",
    strengths: signals.revit_experience === "expert" || signals.revit_experience === "advanced" 
      ? ["Strong Autodesk platform experience", "Proven project delivery track record"]
      : ["Growing technical skills", "Demonstrated commitment to BIM workflows"],
    developmentAreas: signals.collaboration_level === "individual" 
      ? ["Cross-team collaboration", "Enterprise BIM coordination"]
      : ["Advanced model federation", "BIM strategy development"],
    recommendedRoles: rolesByLevel[bimMaturityLevel] || ["BIM Professional"],
    industryFit: ["Architecture", "Engineering", "Construction"],
  };
}

export async function processAutodeskSync(userId: string): Promise<{
  success: boolean;
  signals?: AutodeskCareerSignalsData;
  bimMaturityLevel?: string;
  llmAnalysis?: any;
  error?: string;
}> {
  try {
    const rawData = await syncAutodeskData(userId);
    
    if (!rawData) {
      return { success: false, error: "Failed to fetch Autodesk data" };
    }
    
    const signals = extractCareerSignals(rawData);
    const bimMaturityLevel = determineBIMMaturityLevel(signals);
    const llmAnalysis = await analyzeWithLLM(signals, bimMaturityLevel);
    
    await storage.upsertAutodeskCareerSignals({
      userId,
      syncedAt: new Date(),
      hubsCount: rawData.hubs.length,
      projectsCount: rawData.projects.length,
      revitExperience: signals.revit_experience,
      projectScale: signals.project_scale,
      toolConsistency: signals.tool_consistency,
      bimMaturityLevel: bimMaturityLevel,
      primaryDisciplines: ["BIM", "AEC"],
      softwareUsed: signals.software_proficiency.map(s => s.software),
      collaborationScore: signals.collaboration_level === "enterprise_wide" ? 1.0 
        : signals.collaboration_level === "cross_team" ? 0.75 
        : signals.collaboration_level === "team_based" ? 0.5 
        : 0.25,
      projectTypes: [],
      signals: signals,
      rawMetadata: rawData,
      llmAnalysis: llmAnalysis,
    });
    
    return {
      success: true,
      signals,
      bimMaturityLevel,
      llmAnalysis,
    };
  } catch (error: any) {
    console.error("Autodesk sync processing error:", error);
    return { success: false, error: error.message };
  }
}
