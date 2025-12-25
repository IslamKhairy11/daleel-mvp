import { Router } from "express";
import { storage } from "./storage";
import crypto from "crypto";

const router = Router();

const OAUTH_CONFIGS = {
  linkedin: {
    authUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    apiBaseUrl: "https://api.linkedin.com/v2",
    scopes: ["openid", "profile", "email", "w_member_social"],
    clientIdEnv: "LINKEDIN_CLIENT_ID",
    clientSecretEnv: "LINKEDIN_CLIENT_SECRET",
    supportsRefresh: true,
  },
  github: {
    authUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    apiBaseUrl: "https://api.github.com",
    scopes: ["read:user", "user:email", "repo"],
    clientIdEnv: "GITHUB_CLIENT_ID",
    clientSecretEnv: "GITHUB_CLIENT_SECRET",
    supportsRefresh: false,
  },
  autodesk: {
    authUrl: "https://developer.api.autodesk.com/authentication/v2/authorize",
    tokenUrl: "https://developer.api.autodesk.com/authentication/v2/token",
    apiBaseUrl: "https://developer.api.autodesk.com",
    scopes: ["data:read", "data:write", "account:read"],
    clientIdEnv: "AUTODESK_CLIENT_ID",
    clientSecretEnv: "AUTODESK_CLIENT_SECRET",
    supportsRefresh: true,
  },
  google_calendar: {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    apiBaseUrl: "https://www.googleapis.com",
    scopes: ["https://www.googleapis.com/auth/calendar.readonly", "https://www.googleapis.com/auth/userinfo.email", "https://www.googleapis.com/auth/userinfo.profile"],
    clientIdEnv: "GOOGLE_OAUTH_CLIENT_ID",
    clientSecretEnv: "GOOGLE_OAUTH_CLIENT_SECRET",
    supportsRefresh: true,
  },
  coursera: {
    authUrl: "https://accounts.coursera.org/oauth2/v1/auth",
    tokenUrl: "https://accounts.coursera.org/oauth2/v1/token",
    apiBaseUrl: "https://api.coursera.org/api",
    scopes: ["view_profile"],
    clientIdEnv: "COURSERA_CLIENT_ID",
    clientSecretEnv: "COURSERA_CLIENT_SECRET",
    supportsRefresh: true,
  },
};

type Provider = keyof typeof OAUTH_CONFIGS;

function getRedirectUri(provider: Provider, req: any): string {
  const protocol = req.headers["x-forwarded-proto"] || req.protocol;
  const host = req.headers["x-forwarded-host"] || req.get("host");
  
  // Map provider names to callback URL format matching OAuth app configurations
  const callbackPaths: Record<Provider, string> = {
    github: "/auth/github/callback",
    google_calendar: "/auth/google/callback",
    linkedin: "/auth/linkedin/callback",
    autodesk: "/auth/autodesk/callback",
    coursera: "/auth/coursera/callback",
  };
  
  return `${protocol}://${host}${callbackPaths[provider]}`;
}

function generateState(): string {
  return crypto.randomBytes(32).toString("hex");
}

async function refreshAccessToken(provider: Provider, refreshToken: string): Promise<{ accessToken: string; expiresIn?: number; refreshToken?: string } | null> {
  const config = OAUTH_CONFIGS[provider];
  
  if (!config.supportsRefresh) {
    return null;
  }
  
  const clientId = process.env[config.clientIdEnv];
  const clientSecret = process.env[config.clientSecretEnv];
  
  if (!clientId || !clientSecret) {
    return null;
  }
  
  try {
    const response = await fetch(config.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });
    
    if (!response.ok) {
      console.error(`Token refresh failed for ${provider}:`, await response.text());
      return null;
    }
    
    const data = await response.json();
    return {
      accessToken: data.access_token,
      expiresIn: data.expires_in,
      refreshToken: data.refresh_token,
    };
  } catch (error) {
    console.error(`Token refresh error for ${provider}:`, error);
    return null;
  }
}

async function getValidAccessToken(userId: string, provider: Provider): Promise<string | null> {
  const integration = await storage.getUserIntegration(userId, provider);
  
  if (!integration || !integration.accessToken) {
    return null;
  }
  
  const isExpired = integration.tokenExpiresAt && new Date(integration.tokenExpiresAt) < new Date();
  
  if (!isExpired) {
    return integration.accessToken;
  }
  
  if (!integration.refreshToken) {
    await storage.updateUserIntegration(userId, provider, { status: "expired" });
    return null;
  }
  
  const refreshed = await refreshAccessToken(provider, integration.refreshToken);
  
  if (!refreshed) {
    await storage.updateUserIntegration(userId, provider, { status: "expired" });
    return null;
  }
  
  const newExpiresAt = refreshed.expiresIn
    ? new Date(Date.now() + refreshed.expiresIn * 1000)
    : null;
  
  await storage.updateUserIntegration(userId, provider, {
    accessToken: refreshed.accessToken,
    refreshToken: refreshed.refreshToken || integration.refreshToken,
    tokenExpiresAt: newExpiresAt,
    status: "connected",
  });
  
  return refreshed.accessToken;
}

router.get("/:provider/connect", async (req, res) => {
  try {
    const provider = req.params.provider as Provider;
    const config = OAUTH_CONFIGS[provider];
    
    if (!config) {
      return res.status(400).json({ error: "Invalid provider" });
    }
    
    const userId = (req.session as any)?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const clientId = process.env[config.clientIdEnv];
    
    if (!clientId) {
      return res.status(503).json({ 
        error: "Integration not configured",
        message: `${provider} integration requires API credentials. Please configure ${config.clientIdEnv} in your environment.`,
        provider,
        requiredEnvVars: [config.clientIdEnv, config.clientSecretEnv]
      });
    }
    
    const state = generateState();
    (req.session as any).oauthState = state;
    (req.session as any).oauthProvider = provider;
    
    const redirectUri = getRedirectUri(provider, req);
    
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: config.scopes.join(" "),
      state: state,
    });
    
    if (provider === "google_calendar") {
      params.append("access_type", "offline");
      params.append("prompt", "consent");
    }
    
    const authUrl = `${config.authUrl}?${params.toString()}`;
    res.json({ authUrl, provider });
  } catch (error: any) {
    console.error(`OAuth connect error for ${req.params.provider}:`, error);
    res.status(500).json({ error: "Failed to initiate OAuth flow" });
  }
});

router.get("/:provider/callback", async (req, res) => {
  try {
    const provider = req.params.provider as Provider;
    const config = OAUTH_CONFIGS[provider];
    const { code, state, error: oauthError } = req.query;
    
    if (oauthError) {
      return res.redirect(`/settings?error=${encodeURIComponent(oauthError as string)}`);
    }
    
    if (!config) {
      return res.redirect("/settings?error=invalid_provider");
    }
    
    const userId = (req.session as any)?.userId;
    const savedState = (req.session as any)?.oauthState;
    
    if (!userId) {
      return res.redirect("/auth?error=not_authenticated");
    }
    
    if (state !== savedState) {
      return res.redirect("/settings?error=invalid_state");
    }
    
    const clientId = process.env[config.clientIdEnv];
    const clientSecret = process.env[config.clientSecretEnv];
    
    if (!clientId || !clientSecret) {
      return res.redirect("/settings?error=integration_not_configured");
    }
    
    const redirectUri = getRedirectUri(provider, req);
    
    const tokenResponse = await fetch(config.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code: code as string,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    
    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error(`Token exchange failed for ${provider}:`, errorText);
      return res.redirect("/settings?error=token_exchange_failed");
    }
    
    const tokenData = await tokenResponse.json();
    
    const expiresAt = tokenData.expires_in 
      ? new Date(Date.now() + tokenData.expires_in * 1000)
      : null;
    
    let providerData: any = {};
    let providerUserId = "";
    let providerEmail = "";
    
    try {
      const profileData = await fetchProviderProfile(provider, tokenData.access_token);
      providerData = profileData.data;
      providerUserId = profileData.userId;
      providerEmail = profileData.email;
    } catch (profileError) {
      console.error(`Failed to fetch profile for ${provider}:`, profileError);
    }
    
    await storage.upsertUserIntegration({
      userId,
      provider,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || null,
      tokenExpiresAt: expiresAt,
      providerUserId,
      providerEmail,
      providerData,
      status: "connected",
      lastSyncAt: new Date(),
    });
    
    delete (req.session as any).oauthState;
    delete (req.session as any).oauthProvider;
    
    res.redirect(`/settings?connected=${provider}`);
  } catch (error: any) {
    console.error(`OAuth callback error for ${req.params.provider}:`, error);
    res.redirect("/settings?error=oauth_failed");
  }
});

async function fetchProviderProfile(provider: Provider, accessToken: string): Promise<{ data: any; userId: string; email: string }> {
  switch (provider) {
    case "github": {
      const [userRes, reposRes, emailsRes] = await Promise.all([
        fetch("https://api.github.com/user", {
          headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github.v3+json" },
        }),
        fetch("https://api.github.com/user/repos?per_page=100&sort=updated", {
          headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github.v3+json" },
        }),
        fetch("https://api.github.com/user/emails", {
          headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github.v3+json" },
        }),
      ]);
      
      const user = await userRes.json();
      const repos = await reposRes.json();
      const emails = await emailsRes.json();
      
      const primaryEmail = emails.find((e: any) => e.primary)?.email || user.email || "";
      
      const languages = new Set<string>();
      const techStack = new Set<string>();
      
      if (Array.isArray(repos)) {
        repos.forEach((repo: any) => {
          if (repo.language) languages.add(repo.language);
          if (repo.topics) repo.topics.forEach((t: string) => techStack.add(t));
        });
      }
      
      return {
        data: {
          profile: {
            username: user.login,
            name: user.name,
            bio: user.bio,
            company: user.company,
            location: user.location,
            publicRepos: user.public_repos,
            followers: user.followers,
            createdAt: user.created_at,
          },
          repos: Array.isArray(repos) ? repos.slice(0, 20).map((r: any) => ({
            name: r.name,
            description: r.description,
            language: r.language,
            stars: r.stargazers_count,
            forks: r.forks_count,
            topics: r.topics,
            updatedAt: r.updated_at,
          })) : [],
          languages: Array.from(languages),
          techStack: Array.from(techStack),
          contributionStats: {
            totalRepos: user.public_repos,
            totalContributions: repos?.length || 0,
          },
        },
        userId: user.id?.toString() || "",
        email: primaryEmail,
      };
    }
    
    case "linkedin": {
      // Use OpenID Connect userinfo endpoint (works with openid, profile, email scopes)
      const userInfoRes = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      
      const userInfo = await userInfoRes.json();
      
      return {
        data: {
          profile: {
            firstName: userInfo.given_name || "",
            lastName: userInfo.family_name || "",
            fullName: userInfo.name || "",
            picture: userInfo.picture || "",
            headline: userInfo.headline || "",
            locale: userInfo.locale?.language || "en",
          },
        },
        userId: userInfo.sub || "",
        email: userInfo.email || "",
      };
    }
    
    case "google_calendar": {
      const [userRes, calendarRes] = await Promise.all([
        fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ]);
      
      const user = await userRes.json();
      const calendars = await calendarRes.json();
      
      return {
        data: {
          profile: {
            name: user.name,
            email: user.email,
            picture: user.picture,
          },
          calendars: calendars.items?.slice(0, 10) || [],
        },
        userId: user.id || "",
        email: user.email || "",
      };
    }
    
    case "autodesk": {
      const userRes = await fetch("https://developer.api.autodesk.com/userprofile/v1/users/@me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const user = await userRes.json();
      
      return {
        data: {
          profile: {
            userName: user.userName,
            emailId: user.emailId,
            firstName: user.firstName,
            lastName: user.lastName,
            profileImages: user.profileImages,
          },
        },
        userId: user.userId || "",
        email: user.emailId || "",
      };
    }
    
    case "coursera": {
      return {
        data: { profile: {} },
        userId: "",
        email: "",
      };
    }
    
    default:
      return { data: {}, userId: "", email: "" };
  }
}

router.get("/:provider/status", async (req, res) => {
  try {
    const provider = req.params.provider as Provider;
    const userId = (req.session as any)?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const integration = await storage.getUserIntegration(userId, provider);
    
    if (!integration) {
      return res.json({ connected: false, status: "disconnected" });
    }
    
    const isExpired = integration.tokenExpiresAt && new Date(integration.tokenExpiresAt) < new Date();
    
    res.json({
      connected: integration.status === "connected" && !isExpired,
      status: isExpired ? "expired" : integration.status,
      lastSyncAt: integration.lastSyncAt,
      providerEmail: integration.providerEmail,
      providerData: integration.providerData,
    });
  } catch (error: any) {
    console.error(`Status check error for ${req.params.provider}:`, error);
    res.status(500).json({ error: "Failed to check integration status" });
  }
});

router.post("/:provider/disconnect", async (req, res) => {
  try {
    const provider = req.params.provider as Provider;
    const userId = (req.session as any)?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    await storage.deleteUserIntegration(userId, provider);
    
    res.json({ success: true, message: `${provider} disconnected successfully` });
  } catch (error: any) {
    console.error(`Disconnect error for ${req.params.provider}:`, error);
    res.status(500).json({ error: "Failed to disconnect integration" });
  }
});

router.post("/:provider/sync", async (req, res) => {
  try {
    const provider = req.params.provider as Provider;
    const userId = (req.session as any)?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const config = OAUTH_CONFIGS[provider];
    if (!config) {
      return res.status(400).json({ error: "Invalid provider" });
    }
    
    const clientId = process.env[config.clientIdEnv];
    if (!clientId) {
      return res.status(503).json({ 
        error: "Integration not configured",
        message: `${provider} integration requires API credentials. Please configure ${config.clientIdEnv} and ${config.clientSecretEnv} in your environment.`,
        provider,
        requiredEnvVars: [config.clientIdEnv, config.clientSecretEnv]
      });
    }
    
    const accessToken = await getValidAccessToken(userId, provider);
    
    if (!accessToken) {
      return res.status(400).json({ 
        error: "Integration not connected or token expired",
        needsReconnect: true 
      });
    }
    
    const profileData = await fetchProviderProfile(provider, accessToken);
    
    await storage.updateUserIntegration(userId, provider, {
      providerData: profileData.data,
      lastSyncAt: new Date(),
    });
    
    const profile = await storage.getProfileByUserId(userId);
    if (profile) {
      await syncToCareerDigitalTwin(userId, profile.id, provider, profileData.data);
    }
    
    res.json({ 
      success: true, 
      message: `${provider} data synced successfully`,
      data: profileData.data,
      lastSyncAt: new Date(),
    });
  } catch (error: any) {
    console.error(`Sync error for ${req.params.provider}:`, error);
    res.status(500).json({ error: "Failed to sync data", details: error.message });
  }
});

async function syncToCareerDigitalTwin(userId: string, profileId: string, provider: Provider, providerData: any) {
  const talentDataRecord = await storage.getTalentDataByProfileId(profileId);
  const currentTwin: any = talentDataRecord?.careerDigitalTwin || {};
  
  let updates: any = {};
  
  switch (provider) {
    case "github":
      updates = {
        skills: {
          ...currentTwin.skills,
          technical_skills: {
            ...(currentTwin.skills?.technical_skills || {}),
            programming_languages: providerData.languages || [],
            frameworks_tools: providerData.techStack?.slice(0, 20) || [],
          },
        },
        projects: [
          ...(currentTwin.projects || []),
          ...(providerData.repos || []).slice(0, 5).map((repo: any) => ({
            project_name: repo.name,
            role: "Developer",
            tools_used: [repo.language, ...(repo.topics || [])].filter(Boolean),
            year: new Date(repo.updatedAt).getFullYear(),
            key_achievements: repo.description ? [repo.description] : [],
          })),
        ],
        external_profiles: {
          ...(currentTwin.external_profiles || {}),
          github: {
            username: providerData.profile?.username,
            url: `https://github.com/${providerData.profile?.username}`,
            repos: providerData.profile?.publicRepos,
            followers: providerData.profile?.followers,
            syncedAt: new Date().toISOString(),
          },
        },
      };
      break;
    
    case "linkedin":
      updates = {
        personal_info: {
          ...currentTwin.personal_info,
          full_name: `${providerData.profile?.firstName || ""} ${providerData.profile?.lastName || ""}`.trim() || currentTwin.personal_info?.full_name,
        },
        professional_summary: {
          ...currentTwin.professional_summary,
          title: providerData.profile?.headline || currentTwin.professional_summary?.title,
        },
        external_profiles: {
          ...(currentTwin.external_profiles || {}),
          linkedin: {
            syncedAt: new Date().toISOString(),
          },
        },
      };
      break;
    
    case "autodesk":
      updates = {
        skills: {
          ...currentTwin.skills,
          technical_skills: {
            ...(currentTwin.skills?.technical_skills || {}),
            bim_software: [...(currentTwin.skills?.technical_skills?.bim_software || []), "Autodesk Platform"],
          },
        },
        external_profiles: {
          ...(currentTwin.external_profiles || {}),
          autodesk: {
            userName: providerData.profile?.userName,
            syncedAt: new Date().toISOString(),
          },
        },
      };
      break;
    
    case "google_calendar":
      updates = {
        work_preferences: {
          ...(currentTwin.work_preferences || {}),
          calendar_connected: true,
          availability_synced: true,
        },
        external_profiles: {
          ...(currentTwin.external_profiles || {}),
          google_calendar: {
            email: providerData.profile?.email,
            calendarsCount: providerData.calendars?.length || 0,
            syncedAt: new Date().toISOString(),
          },
        },
      };
      break;
    
    case "coursera":
      updates = {
        certifications: [
          ...(currentTwin.certifications || []),
          ...(providerData.courses || []).map((course: any) => ({
            name: course.name,
            year: new Date().getFullYear(),
          })),
        ],
        external_profiles: {
          ...(currentTwin.external_profiles || {}),
          coursera: {
            syncedAt: new Date().toISOString(),
          },
        },
      };
      break;
  }
  
  const mergedTwin = deepMerge(currentTwin, updates);
  mergedTwin.digital_twin_metadata = {
    ...mergedTwin.digital_twin_metadata,
    last_updated: new Date().toISOString(),
    version: "1.1.0",
  };
  
  await storage.updateTalentData(profileId, { careerDigitalTwin: mergedTwin });
}

function deepMerge(target: any, source: any): any {
  const result = { ...target };
  
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
      result[key] = deepMerge(target[key] || {}, source[key]);
    } else if (Array.isArray(source[key]) && Array.isArray(target[key])) {
      const existingNames = new Set(target[key].map((item: any) => 
        typeof item === 'object' ? item.project_name || item.name : item
      ));
      const newItems = source[key].filter((item: any) => {
        const itemName = typeof item === 'object' ? item.project_name || item.name : item;
        return !existingNames.has(itemName);
      });
      result[key] = [...target[key], ...newItems];
    } else {
      result[key] = source[key];
    }
  }
  
  return result;
}

router.get("/all/status", async (req, res) => {
  try {
    const userId = (req.session as any)?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const integrations = await storage.getAllUserIntegrations(userId);
    
    const statusMap: Record<string, any> = {};
    
    for (const provider of Object.keys(OAUTH_CONFIGS)) {
      const integration = integrations.find((i: any) => i.provider === provider);
      
      if (!integration) {
        statusMap[provider] = { connected: false, status: "disconnected" };
      } else {
        const isExpired = integration.tokenExpiresAt && new Date(integration.tokenExpiresAt) < new Date();
        statusMap[provider] = {
          connected: integration.status === "connected" && !isExpired,
          status: isExpired ? "expired" : integration.status,
          lastSyncAt: integration.lastSyncAt,
          providerEmail: integration.providerEmail,
        };
      }
    }
    
    res.json({ integrations: statusMap });
  } catch (error: any) {
    console.error("Failed to get all integration statuses:", error);
    res.status(500).json({ error: "Failed to get integration statuses" });
  }
});

export default router;
