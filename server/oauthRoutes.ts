import { Router } from "express";
import { storage } from "./storage";
import crypto from "crypto";

const router = Router();

// Secret for signing state tokens (use environment variable in production)
const STATE_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

// Create a signed state token that doesn't depend on session
function createSignedState(provider: string, data?: Record<string, any>): string {
  const nonce = crypto.randomBytes(16).toString("hex");
  const timestamp = Date.now();
  const payload = JSON.stringify({ provider, nonce, timestamp, ...data });
  const signature = crypto.createHmac("sha256", STATE_SECRET).update(payload).digest("hex");
  return Buffer.from(`${payload}|${signature}`).toString("base64url");
}

// Verify a signed state token
function verifySignedState(token: string): { valid: boolean; data?: any } {
  try {
    const decoded = Buffer.from(token, "base64url").toString();
    const [payload, signature] = decoded.split("|");
    const expectedSignature = crypto.createHmac("sha256", STATE_SECRET).update(payload).digest("hex");
    
    if (signature !== expectedSignature) {
      return { valid: false };
    }
    
    const data = JSON.parse(payload);
    
    // Check timestamp (valid for 10 minutes)
    if (Date.now() - data.timestamp > 10 * 60 * 1000) {
      return { valid: false };
    }
    
    return { valid: true, data };
  } catch {
    return { valid: false };
  }
}

const OAUTH_CONFIGS = {
  linkedin: {
    authUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    apiBaseUrl: "https://api.linkedin.com/v2",
    scopes: ["openid", "profile", "email", "w_member_social"],
    clientIdEnv: "LINKEDIN_CLIENT_ID",
    clientSecretEnv: "LINKEDIN_CLIENT_SECRET",
    supportsRefresh: true,
    useDevRedirect: false,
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
    scopes: ["data:read", "data:write", "account:read", "user-profile:read"],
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
  google_auth: {
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    apiBaseUrl: "https://www.googleapis.com",
    scopes: ["openid", "email", "profile"],
    clientIdEnv: "GOOGLE_OAUTH_CLIENT_ID",
    clientSecretEnv: "GOOGLE_OAUTH_CLIENT_SECRET",
    supportsRefresh: true,
  },
};

type Provider = keyof typeof OAUTH_CONFIGS;

function getRedirectUri(provider: Provider, req: any, useLinkedInDevRedirect = false): string {
  const config = OAUTH_CONFIGS[provider] as any;
  
  // For LinkedIn, only use dev redirect if explicitly requested (for manual code flow)
  if (provider === "linkedin" && useLinkedInDevRedirect && config.devRedirectUri) {
    return config.devRedirectUri;
  }
  
  const protocol = req.headers["x-forwarded-proto"] || req.protocol;
  const host = req.headers["x-forwarded-host"] || req.get("host");
  
  // Map provider names to callback URL format matching OAuth app configurations
  const callbackPaths: Record<Provider, string> = {
    github: "/auth/github/callback",
    google_calendar: "/auth/google/callback",
    linkedin: "/auth/linkedin/callback",
    autodesk: "/auth/autodesk/callback",
    coursera: "/auth/coursera/callback",
    google_auth: "/auth/google-auth/callback",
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
    
    // For LinkedIn, check query param for manual code flow (default to standard OAuth)
    const useLinkedInDevRedirect = provider === "linkedin" && req.query.useDevRedirect === "true";
    const redirectUri = getRedirectUri(provider, req, useLinkedInDevRedirect);
    
    const state = generateState();
    (req.session as any).oauthState = state;
    (req.session as any).oauthProvider = provider;
    (req.session as any).linkedInUseDevRedirect = useLinkedInDevRedirect;
    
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
    res.json({ authUrl, provider, useDevRedirect: useLinkedInDevRedirect });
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
    
    // google_auth uses signed state tokens (doesn't require session)
    if (provider === "google_auth") {
      const stateVerification = verifySignedState(state as string);
      if (!stateVerification.valid || stateVerification.data?.provider !== "google_auth") {
        return res.redirect("/auth?error=invalid_state");
      }
    } else {
      // Other providers use session-based state
      if (!userId) {
        return res.redirect("/auth?error=not_authenticated");
      }
      
      const savedState = (req.session as any)?.oauthState;
      if (state !== savedState) {
        return res.redirect("/settings?error=invalid_state");
      }
    }
    
    const clientId = process.env[config.clientIdEnv];
    const clientSecret = process.env[config.clientSecretEnv];
    
    if (!clientId || !clientSecret) {
      return res.redirect("/settings?error=integration_not_configured");
    }
    
    // For LinkedIn, use the stored flag to determine which redirect URI was used
    const useLinkedInDevRedirect = provider === "linkedin" && (req.session as any)?.linkedInUseDevRedirect;
    const redirectUri = getRedirectUri(provider, req, useLinkedInDevRedirect);
    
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
    
    // google_auth is for authentication, not integration storage
    if (provider === "google_auth") {
      delete (req.session as any).oauthState;
      delete (req.session as any).oauthProvider;
      
      // Handle Google sign-in/sign-up flow
      return await handleGoogleAuthCallback(req, res, providerEmail, providerData, providerUserId);
    }
    
    // Type assertion to exclude google_auth from storage provider type
    const storageProvider = provider as Exclude<Provider, "google_auth">;
    
    await storage.upsertUserIntegration({
      userId,
      provider: storageProvider,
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
      // Use OpenID Connect userinfo endpoint (most reliable with current scopes)
      const userInfoRes = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      
      if (!userInfoRes.ok) {
        console.error("LinkedIn userinfo fetch failed:", userInfoRes.status, await userInfoRes.text());
        return { data: { profile: {} }, userId: "", email: "" };
      }
      
      const userInfo = await userInfoRes.json();
      
      // Try to get additional profile data from /me endpoint (may fail without r_liteprofile)
      let meData: any = {};
      try {
        const meRes = await fetch("https://api.linkedin.com/v2/me?projection=(id,localizedFirstName,localizedLastName,localizedHeadline,vanityName,profilePicture(displayImage~:playableStreams))", {
          headers: { 
            Authorization: `Bearer ${accessToken}`,
            "X-Restli-Protocol-Version": "2.0.0",
          },
        });
        if (meRes.ok) {
          meData = await meRes.json();
        }
      } catch (e) {
        console.log("LinkedIn /me endpoint not available with current scopes");
      }
      
      // Extract headline from either endpoint
      const headline = meData.localizedHeadline || userInfo.headline || "";
      
      // Get profile picture URL
      let pictureUrl = userInfo.picture || "";
      if (meData.profilePicture?.["displayImage~"]?.elements?.[0]?.identifiers?.[0]?.identifier) {
        pictureUrl = meData.profilePicture["displayImage~"].elements[0].identifiers[0].identifier;
      }
      
      return {
        data: {
          profile: {
            firstName: userInfo.given_name || meData.localizedFirstName || "",
            lastName: userInfo.family_name || meData.localizedLastName || "",
            fullName: userInfo.name || `${meData.localizedFirstName || ""} ${meData.localizedLastName || ""}`.trim(),
            picture: pictureUrl,
            headline: headline,
            vanityName: meData.vanityName || "",
            locale: userInfo.locale?.language || "en",
            linkedInId: meData.id || userInfo.sub || "",
          },
        },
        userId: userInfo.sub || meData.id || "",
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
    
    case "google_auth": {
      const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const user = await userRes.json();
      
      return {
        data: {
          profile: {
            name: user.name,
            email: user.email,
            picture: user.picture,
            given_name: user.given_name,
            family_name: user.family_name,
          },
        },
        userId: user.id || "",
        email: user.email || "",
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

// Handle Google Auth sign-in/sign-up callback
async function handleGoogleAuthCallback(req: any, res: any, email: string, providerData: any, googleId: string) {
  try {
    if (!email) {
      return res.redirect("/auth?error=google_no_email");
    }
    
    // Check if user exists with this email
    let user = await storage.getUserByEmail(email);
    
    if (user) {
      // User exists - log them in
      (req.session as any).userId = user.id;
      (req.session as any).userRole = user.role;
      
      // Update Google ID if not set
      if (!user.googleId) {
        await storage.updateUser(user.id, { googleId });
      }
      
      // Redirect based on role
      if (user.role === "employer") {
        return res.redirect("/employer/dashboard");
      } else {
        return res.redirect("/career-twin");
      }
    } else {
      // New user - store Google data in session for signup completion
      (req.session as any).googleSignupData = {
        email,
        googleId,
        name: providerData.profile?.name || "",
        firstName: providerData.profile?.given_name || "",
        lastName: providerData.profile?.family_name || "",
        picture: providerData.profile?.picture || "",
      };
      
      // Redirect to complete signup (choose role, etc.)
      return res.redirect("/auth?mode=google-signup");
    }
  } catch (error: any) {
    console.error("Google auth callback error:", error);
    return res.redirect("/auth?error=google_auth_failed");
  }
}

// LinkedIn manual code submission (for dev redirect tool)
router.post("/linkedin/submit-code", async (req, res) => {
  try {
    const { code } = req.body;
    const userId = (req.session as any)?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    if (!code) {
      return res.status(400).json({ error: "Authorization code is required" });
    }
    
    const config = OAUTH_CONFIGS.linkedin;
    const clientId = process.env[config.clientIdEnv];
    const clientSecret = process.env[config.clientSecretEnv];
    
    if (!clientId || !clientSecret) {
      return res.status(503).json({ error: "LinkedIn integration not configured" });
    }
    
    // Use the dev redirect URI for token exchange (must match what was used in auth request)
    const redirectUri = (config as any).devRedirectUri || "https://www.linkedin.com/developers/tools/oauth/redirect";
    
    const tokenResponse = await fetch(config.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code: code,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    
    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("LinkedIn token exchange failed:", errorText);
      return res.status(400).json({ error: "Token exchange failed", details: errorText });
    }
    
    const tokenData = await tokenResponse.json();
    
    const expiresAt = tokenData.expires_in 
      ? new Date(Date.now() + tokenData.expires_in * 1000)
      : null;
    
    // Fetch profile data
    let providerData: any = {};
    let providerUserId = "";
    let providerEmail = "";
    
    try {
      const profileData = await fetchProviderProfile("linkedin", tokenData.access_token);
      providerData = profileData.data;
      providerUserId = profileData.userId;
      providerEmail = profileData.email;
    } catch (profileError) {
      console.error("Failed to fetch LinkedIn profile:", profileError);
    }
    
    await storage.upsertUserIntegration({
      userId,
      provider: "linkedin",
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || null,
      tokenExpiresAt: expiresAt,
      providerUserId,
      providerEmail,
      providerData,
      status: "connected",
      lastSyncAt: new Date(),
    });
    
    res.json({ 
      success: true, 
      message: "LinkedIn connected successfully",
      providerEmail,
    });
  } catch (error: any) {
    console.error("LinkedIn code submission error:", error);
    res.status(500).json({ error: "Failed to connect LinkedIn" });
  }
});

// Google auth connect route (for sign-in/sign-up - doesn't require existing session)
router.get("/google_auth/connect-public", async (req, res) => {
  try {
    const config = OAUTH_CONFIGS.google_auth;
    const clientId = process.env[config.clientIdEnv];
    
    if (!clientId) {
      return res.status(503).json({ 
        error: "Google authentication not configured",
        message: "Google OAuth requires API credentials. Please configure GOOGLE_OAUTH_CLIENT_ID in your environment."
      });
    }
    
    // Use signed state token for Google auth (doesn't require session)
    const state = createSignedState("google_auth");
    
    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.get("host");
    const redirectUri = `${protocol}://${host}/auth/google-auth/callback`;
    
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: config.scopes.join(" "),
      state: state,
      access_type: "offline",
      prompt: "consent",
    });
    
    const authUrl = `${config.authUrl}?${params.toString()}`;
    res.json({ authUrl, provider: "google_auth" });
  } catch (error: any) {
    console.error("Google auth connect error:", error);
    res.status(500).json({ error: "Failed to initiate Google authentication" });
  }
});

// Complete Google signup with role selection
router.post("/google_auth/complete-signup", async (req, res) => {
  try {
    const { role } = req.body;
    const googleData = (req.session as any)?.googleSignupData;
    
    if (!googleData) {
      return res.status(400).json({ error: "No Google signup data found. Please start over." });
    }
    
    if (!role || !["talent", "employer"].includes(role)) {
      return res.status(400).json({ error: "Valid role is required (talent or employer)" });
    }
    
    // Create new user with Google data
    const newUser = await storage.createUser({
      email: googleData.email,
      username: googleData.email.split("@")[0],
      password: "", // No password for Google auth users
      role: role,
      googleId: googleData.googleId,
    });
    
    // Create profile
    const profile = await storage.createProfile({
      userId: newUser.id,
      fullName: googleData.name || `${googleData.firstName} ${googleData.lastName}`.trim(),
      email: googleData.email,
      avatar: googleData.picture || null,
    });
    
    // If talent, create talent data record
    if (role === "talent") {
      await storage.createTalentData({
        profileId: profile.id,
        careerDigitalTwin: {
          personal_info: {
            full_name: googleData.name,
            email: googleData.email,
          },
        },
      });
    }
    
    // Log them in
    (req.session as any).userId = newUser.id;
    (req.session as any).userRole = newUser.role;
    delete (req.session as any).googleSignupData;
    
    res.json({ 
      success: true, 
      user: { id: newUser.id, email: newUser.email, role: newUser.role },
      redirectTo: role === "employer" ? "/employer/dashboard" : "/career-twin",
    });
  } catch (error: any) {
    console.error("Google signup completion error:", error);
    if (error.message?.includes("duplicate") || error.code === "23505") {
      return res.status(400).json({ error: "An account with this email already exists" });
    }
    res.status(500).json({ error: "Failed to complete signup" });
  }
});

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
