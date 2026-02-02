import { Express, Request, Response } from "express";
import { storage } from "./storage";
import { createMockDigitalTwin, careerDigitalTwinFullSchema } from "@shared/digitalTwinTypes";
import { 
  evaluateCandidateWithLLM, 
  evaluateMultipleCandidates, 
  prepareJobForMatching, 
  prepareCandidateForMatching,
  MATCH_WEIGHTS,
  DETERMINISTIC_WEIGHTS,
  CandidateMatchResult,
  deterministicMatchingService,
  DeterministicMatchResult,
  calculateNodeJSDeterministicScore
} from "./aiMatchingService";
import { skillVerificationService } from "./skillVerificationService";

const USE_DETERMINISTIC_SCORING = process.env.USE_DETERMINISTIC_SCORING !== 'false';

async function getVerifiedSkillsForProfile(profileId: string): Promise<{ skillName: string; overallScore: number; confidenceLevel: string }[]> {
  try {
    const scores = await skillVerificationService.getTalentSkillScoresForEmployer(profileId);
    return scores.map(s => ({
      skillName: s.skillName,
      overallScore: s.overallScore,
      confidenceLevel: s.confidenceLevel,
    }));
  } catch (error) {
    console.error(`[Matching] Error fetching verified skills for profile ${profileId}:`, error);
    return [];
  }
}

export function registerAIRoutes(app: Express) {
  // ==========================================
  // DIGITAL TWIN CRUD ENDPOINTS
  // ==========================================
  
  // GET full digital twin
  app.get("/api/digital-twin/:profileId", async (req: Request, res: Response) => {
    try {
      const talentData = await storage.getTalentDataByProfileId(req.params.profileId);
      if (!talentData) {
        return res.status(404).json({ error: "Digital twin not found" });
      }
      res.json(talentData.careerDigitalTwin || createMockDigitalTwin(req.params.profileId));
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch digital twin", details: error.message });
    }
  });

  // GET digital twin status (integration sync status)
  app.get("/api/digital-twin/:profileId/status", async (req: Request, res: Response) => {
    try {
      const talentData = await storage.getTalentDataByProfileId(req.params.profileId);
      const twin = talentData?.careerDigitalTwin as any;
      
      // Get userId from profile to fetch actual integration statuses
      const profile = await storage.getProfileById(req.params.profileId);
      const userId = profile?.userId;
      
      // Fetch actual integration statuses from user_integrations table
      let integrations: Record<string, any> = {
        linkedin: { connected: false, status: "disconnected" },
        github: { connected: false, status: "disconnected" },
        autodesk: { connected: false, status: "disconnected" },
        google_calendar: { connected: false, status: "disconnected" },
        coursera: { connected: false, status: "disconnected" },
      };
      
      if (userId) {
        const userIntegrations = await storage.getAllUserIntegrations(userId);
        
        for (const integration of userIntegrations) {
          const provider = integration.provider as string;
          const isExpired = integration.tokenExpiresAt && new Date(integration.tokenExpiresAt) < new Date();
          
          integrations[provider] = {
            connected: integration.status === "connected" && !isExpired,
            status: isExpired ? "expired" : integration.status,
            lastSyncAt: integration.lastSyncAt,
            providerEmail: integration.providerEmail,
          };
        }
      }
      
      const overallStatus = Object.values(integrations).some((i: any) => i.connected) ? "partial" : "disconnected";
      const lastSync = twin?.system_metadata?.last_updated || null;
      
      res.json({
        status: overallStatus,
        integrations,
        lastSync,
        completenessScore: twin?.system_metadata?.completeness_score || 0,
        readinessScore: twin?.performance_metrics?.readiness_score || 0,
      });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch status", details: error.message });
    }
  });

  // PATCH update digital twin section
  app.patch("/api/digital-twin/:profileId", async (req: Request, res: Response) => {
    try {
      const { section, data } = req.body;
      const talentData = await storage.getTalentDataByProfileId(req.params.profileId);
      
      if (!talentData) {
        return res.status(404).json({ error: "Digital twin not found" });
      }
      
      const currentTwin = (talentData.careerDigitalTwin as any) || {};
      const updatedTwin = {
        ...currentTwin,
        [section]: { ...(currentTwin[section] || {}), ...data },
        system_metadata: {
          ...currentTwin.system_metadata,
          last_updated: new Date().toISOString(),
          version: "2.0",
        },
      };
      
      await storage.updateTalentData(req.params.profileId, { careerDigitalTwin: updatedTwin });
      res.json({ success: true, digital_twin: updatedTwin });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to update digital twin", details: error.message });
    }
  });

  // ==========================================
  // SYNC WEBHOOK HANDLERS (Mock implementations)
  // ==========================================
  
  // LinkedIn sync
  app.post("/api/sync/linkedin", async (req: Request, res: Response) => {
    try {
      const { userId, accessToken } = req.body;
      
      // Mock LinkedIn data sync
      const syncEvent = await storage.createSyncEvent({
        userId,
        source: "linkedin",
        eventType: "profile_sync",
        payload: { synced_fields: ["experience", "education", "skills", "endorsements"] },
      });
      
      // Simulate async processing
      setTimeout(async () => {
        await storage.updateSyncEvent(syncEvent.id, {
          status: "completed",
          processedAt: new Date(),
        });
      }, 2000);
      
      res.json({ success: true, syncId: syncEvent.id, status: "processing" });
    } catch (error: any) {
      res.status(500).json({ error: "LinkedIn sync failed", details: error.message });
    }
  });

  // GitHub sync
  app.post("/api/sync/github", async (req: Request, res: Response) => {
    try {
      const { userId, accessToken } = req.body;
      
      const syncEvent = await storage.createSyncEvent({
        userId,
        source: "github",
        eventType: "repository_sync",
        payload: { synced_items: ["repositories", "commits", "languages", "contributions"] },
      });
      
      res.json({ success: true, syncId: syncEvent.id, status: "processing" });
    } catch (error: any) {
      res.status(500).json({ error: "GitHub sync failed", details: error.message });
    }
  });

  // Autodesk/Revit sync
  app.post("/api/sync/autodesk", async (req: Request, res: Response) => {
    try {
      const { userId, accessToken } = req.body;
      
      const syncEvent = await storage.createSyncEvent({
        userId,
        source: "autodesk",
        eventType: "revit_usage_sync",
        payload: { synced_items: ["projects", "models", "usage_hours", "collaboration_data"] },
      });
      
      res.json({ success: true, syncId: syncEvent.id, status: "processing" });
    } catch (error: any) {
      res.status(500).json({ error: "Autodesk sync failed", details: error.message });
    }
  });

  // Google Calendar sync
  app.post("/api/sync/google-calendar", async (req: Request, res: Response) => {
    try {
      const { userId, accessToken } = req.body;
      
      const syncEvent = await storage.createSyncEvent({
        userId,
        source: "google_calendar",
        eventType: "work_patterns_sync",
        payload: { synced_items: ["meetings", "focus_time", "work_hours"] },
      });
      
      res.json({ success: true, syncId: syncEvent.id, status: "processing" });
    } catch (error: any) {
      res.status(500).json({ error: "Google Calendar sync failed", details: error.message });
    }
  });

  // Learning platforms sync (Coursera/Udemy)
  app.post("/api/sync/learning", async (req: Request, res: Response) => {
    try {
      const { userId, platform, accessToken } = req.body;
      
      const syncEvent = await storage.createSyncEvent({
        userId,
        source: platform === "udemy" ? "udemy" : "coursera",
        eventType: "learning_sync",
        payload: { synced_items: ["courses", "certificates", "progress", "skills_gained"] },
      });
      
      res.json({ success: true, syncId: syncEvent.id, status: "processing" });
    } catch (error: any) {
      res.status(500).json({ error: "Learning platform sync failed", details: error.message });
    }
  });

  // Get sync status
  app.get("/api/sync/status/:userId", async (req: Request, res: Response) => {
    try {
      const events = await storage.getSyncEventsByUser(req.params.userId);
      res.json({ events });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch sync status", details: error.message });
    }
  });

  // ==========================================
  // AI MATCHING ENDPOINTS - 100% DETERMINISTIC SCORING
  // CRITICAL: LLMs are NEVER used in any scoring path
  // ==========================================
  
  // POST /ai/match - Match talent to jobs using DETERMINISTIC Python AI service
  // CRITICAL: All scoring MUST go through the Python deterministic service
  app.post("/api/ai/match", async (req: Request, res: Response) => {
    try {
      const { talentId, profileId } = req.body;
      
      const talentData = await storage.getTalentDataByProfileId(profileId);
      if (!talentData) {
        return res.status(404).json({ error: "Talent not found" });
      }
      
      const twin = talentData.careerDigitalTwin as any || createMockDigitalTwin(profileId);
      const profile = await storage.getProfileById(profileId);
      
      let useFallback = false;
      const isAvailable = await deterministicMatchingService.isAvailable();
      if (!isAvailable) {
        const started = await deterministicMatchingService.start();
        if (!started) {
          console.log('[Matching] Python AI layer unavailable, using Node.js fallback scoring');
          useFallback = true;
        }
      }
      
      const jobs = await storage.getAllActiveJobPostings();
      
      if (jobs.length === 0) {
        return res.json({
          success: true,
          matches: [],
          totalJobs: 0,
          weights: DETERMINISTIC_WEIGHTS,
          scoringMethod: 'deterministic',
          timestamp: new Date().toISOString(),
        });
      }
      
      const culturalAssessment = profile ? await storage.getCulturalAssessmentByUserId(profile.userId) : null;
      const skills = twin.technical_skills || twin.skills || {};
      const experience = twin.work_experience || [];
      let totalYears = 0;
      if (Array.isArray(experience)) {
        for (const exp of experience) {
          if (exp.duration_years) totalYears += exp.duration_years;
        }
      }
      
      const talentForAI = {
        id: profileId,
        full_name: profile?.fullName || twin.personal_info?.full_name || '',
        email: profile?.email || '',
        skills: {
          technical_skills: skills.primary_skills || [],
          software_proficiency: skills.software || [],
          certifications: skills.certifications || [],
        },
        experience: {
          years_experience: totalYears || talentData?.yearsExperience || 0,
          disciplines: twin.discipline ? [twin.discipline] : [],
          project_types: skills.project_types || [],
          seniority_level: twin.seniority_level || '',
        },
        culture: {
          work_style: typeof culturalAssessment?.workPersonality === 'string' ? culturalAssessment.workPersonality : '',
          values: Array.isArray(culturalAssessment?.motivationDrivers) ? culturalAssessment.motivationDrivers : [],
          preferences: [],
          archetype: typeof twin.cultural_fit?.archetype === 'string' ? twin.cultural_fit.archetype : '',
        },
        location: twin.personal_info?.location || '',
        salary_expectation_min: twin.salary_expectations?.minimum,
        salary_expectation_max: twin.salary_expectations?.maximum,
      };
      
      let anyFallbackUsed = useFallback;
      
      const verifiedSkills = await getVerifiedSkillsForProfile(profileId);
      
      const matches = await Promise.all(jobs.map(async (job) => {
        const jobForAI = {
          id: job.id,
          title: job.title,
          company: job.companyName || '',
          required_skills: {
            technical_skills: job.requiredSkills || [],
            software_proficiency: [],
            certifications: [],
          },
          required_experience: {
            years_experience: job.requiredExperience || 0,
            disciplines: (job as any).discipline ? [(job as any).discipline] : [],
            project_types: [],
            seniority_level: job.seniority || '',
          },
          cultural_fit: {
            work_style: job.workMode || '',
            values: [],
            preferences: [],
            archetype: typeof job.cultureFit === 'string' ? job.cultureFit : '',
          },
          location: job.location || '',
          salary_min: job.salaryMin ?? undefined,
          salary_max: job.salaryMax ?? undefined,
          remote_allowed: job.workMode === 'remote' || job.workMode === 'hybrid',
        };
        
        try {
          let result;
          let matchUsedFallback = false;
          if (useFallback) {
            result = calculateNodeJSDeterministicScore(talentForAI, jobForAI, verifiedSkills);
            matchUsedFallback = true;
          } else {
            result = await deterministicMatchingService.match(talentForAI, jobForAI, false);
          }
          
          return {
            jobId: job.id,
            jobTitle: job.title,
            companyName: job.companyName || "Unknown Company",
            matchScore: result.score.total_score,
            confidence: Math.round(result.score.skills_score),
            missingSkills: [],
            matchingSkills: [],
            riskFactors: [],
            explanation: result.match_reasons.join('; '),
            scoreBreakdown: {
              skills: result.score.skills_score,
              experience: result.score.experience_score,
              culture: result.score.culture_score,
              constraints: result.score.constraints_score,
            },
            fallbackUsed: matchUsedFallback,
          };
        } catch (e) {
          console.error(`[Matching] Error scoring job ${job.id}:`, e);
          anyFallbackUsed = true;
          const fallbackResult = calculateNodeJSDeterministicScore(talentForAI, jobForAI, verifiedSkills);
          return {
            jobId: job.id,
            jobTitle: job.title,
            companyName: job.companyName || "Unknown Company",
            matchScore: fallbackResult.score.total_score,
            confidence: Math.round(fallbackResult.score.skills_score),
            missingSkills: [],
            matchingSkills: [],
            riskFactors: [],
            explanation: fallbackResult.match_reasons.join('; '),
            scoreBreakdown: {
              skills: fallbackResult.score.skills_score,
              experience: fallbackResult.score.experience_score,
              culture: fallbackResult.score.culture_score,
              constraints: fallbackResult.score.constraints_score,
            },
            fallbackUsed: true,
          };
        }
      }));
      
      const validMatches = matches.filter((m): m is NonNullable<typeof m> => m !== null);
      const sortedMatches = validMatches.sort((a, b) => b.matchScore - a.matchScore);
      
      res.json({
        success: true,
        matches: sortedMatches,
        totalJobs: jobs.length,
        weights: DETERMINISTIC_WEIGHTS,
        scoringMethod: anyFallbackUsed ? 'deterministic_fallback' : 'deterministic',
        fallbackUsed: anyFallbackUsed,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(500).json({ error: "Matching failed", details: error.message });
    }
  });

  // POST /ai/skill-gap - Analyze skill gaps
  app.post("/api/ai/skill-gap", async (req: Request, res: Response) => {
    try {
      const { userId, profileId, targetRole } = req.body;
      
      const talentData = await storage.getTalentDataByProfileId(profileId);
      if (!talentData) {
        return res.status(404).json({ error: "Talent not found" });
      }
      
      const twin = talentData.careerDigitalTwin as any || {};
      const currentSkills = twin.skills?.technical_skills?.map((s: any) => s.name) || [];
      
      // Define required skills for common roles
      const roleSkillsMap: Record<string, string[]> = {
        "BIM Manager": ["Revit", "Navisworks", "BIM 360", "Dynamo", "Project Management", "Team Leadership"],
        "MEP Engineer": ["Revit MEP", "AutoCAD", "Load Calculations", "HVAC Design", "Plumbing Design"],
        "Structural Engineer": ["Revit Structure", "ETABS", "SAP2000", "AutoCAD", "Structural Analysis"],
        "Architect": ["Revit Architecture", "SketchUp", "Rhino", "Adobe Creative Suite", "3D Visualization"],
      };
      
      const requiredSkills = roleSkillsMap[targetRole] || roleSkillsMap["BIM Manager"];
      const gapSkills = requiredSkills.filter(skill =>
        !currentSkills.some((cs: string) => cs.toLowerCase().includes(skill.toLowerCase()))
      );
      
      const recommendations = gapSkills.map(skill => ({
        skill,
        priority: gapSkills.indexOf(skill) < 2 ? "high" : "medium",
        resources: [
          { title: `${skill} Fundamentals`, url: "https://www.linkedin.com/learning", type: "course" },
          { title: `${skill} Certification`, url: "https://www.autodesk.com/certifications", type: "certification" },
        ],
      }));
      
      // Save analysis
      const analysis = await storage.createSkillGapAnalysis({
        userId,
        targetRole,
        currentSkills,
        requiredSkills,
        gapSkills,
        recommendations,
        estimatedTimeMonths: Math.ceil(gapSkills.length * 1.5),
      });
      
      res.json({
        success: true,
        analysis: {
          id: analysis.id,
          targetRole,
          currentSkills,
          requiredSkills,
          gapSkills,
          recommendations,
          estimatedTimeMonths: Math.ceil(gapSkills.length * 1.5),
          readinessPercentage: Math.round(((requiredSkills.length - gapSkills.length) / requiredSkills.length) * 100),
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: "Skill gap analysis failed", details: error.message });
    }
  });

  // POST /ai/career-path - Generate career path recommendations
  app.post("/api/ai/career-path", async (req: Request, res: Response) => {
    try {
      const { profileId, targetRole } = req.body;
      
      const talentData = await storage.getTalentDataByProfileId(profileId);
      if (!talentData) {
        return res.status(404).json({ error: "Talent not found" });
      }
      
      const twin = talentData.careerDigitalTwin as any || {};
      const currentTitle = twin.identity?.professional_headline || "BIM Engineer";
      const experience = twin.experience?.total_years || 3;
      
      // Generate career path milestones
      const careerPath = {
        currentPosition: currentTitle,
        targetPosition: targetRole || "BIM Director",
        estimatedYears: 5,
        milestones: [
          {
            year: 1,
            title: "Senior BIM Coordinator",
            requirements: ["Lead 2+ major projects", "Obtain BIM Manager certification"],
            skills: ["Advanced Dynamo", "Team Management"],
          },
          {
            year: 2,
            title: "BIM Manager",
            requirements: ["Manage BIM team of 5+", "Implement company BIM standards"],
            skills: ["Project Management", "ISO 19650"],
          },
          {
            year: 4,
            title: "BIM Director",
            requirements: ["Strategic leadership", "Multi-project oversight"],
            skills: ["Digital Transformation", "Executive Communication"],
          },
        ],
        learningPlan: [
          { course: "Project Management Professional (PMP)", priority: "high", duration: "3 months" },
          { course: "Digital Twin Technologies", priority: "medium", duration: "2 months" },
          { course: "Leadership in Construction", priority: "medium", duration: "1 month" },
        ],
        insights: [
          "Your Revit expertise is a strong foundation for advancement",
          "Consider gaining more experience with Python/Dynamo automation",
          "Leadership roles require strong communication skills",
        ],
      };
      
      res.json({
        success: true,
        careerPath,
        generatedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(500).json({ error: "Career path generation failed", details: error.message });
    }
  });

  // GET /ai/insights - Get AI-generated insights
  app.get("/api/ai/insights/:profileId", async (req: Request, res: Response) => {
    try {
      const talentData = await storage.getTalentDataByProfileId(req.params.profileId);
      const twin = talentData?.careerDigitalTwin as any || createMockDigitalTwin(req.params.profileId);
      
      const insights = [
        {
          type: "strength",
          title: "Strong Technical Foundation",
          description: `Your ${twin.skills?.technical_skills?.[0]?.name || "Revit"} skills are in high demand in the MENA region.`,
          actionable: false,
        },
        {
          type: "opportunity",
          title: "Skill Verification",
          description: "Complete skill assessments to increase your visibility to employers by 40%.",
          actionable: true,
          action: { label: "Start Assessment", route: "/dashboard" },
        },
        {
          type: "trend",
          title: "Market Insight",
          description: "BIM professionals with Python skills earn 25% more on average.",
          actionable: true,
          action: { label: "Learn Python", route: "/courses" },
        },
        {
          type: "match",
          title: "New Opportunities",
          description: "3 new positions match your profile this week.",
          actionable: true,
          action: { label: "View Matches", route: "/job-matches" },
        },
      ];
      
      res.json({
        success: true,
        insights,
        readinessScore: twin.performance_metrics?.readiness_score || 75,
        lastUpdated: twin.system_metadata?.last_updated || new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to generate insights", details: error.message });
    }
  });

  // ==========================================
  // LLM-BASED MATCHING ENDPOINTS (Advanced AI Matching)
  // ==========================================

  // POST /api/employer/matches/evaluate - Evaluate candidates against a job using 100% DETERMINISTIC scoring
  // CRITICAL: LLMs are NEVER used in scoring path - only for optional text explanations
  app.post("/api/employer/matches/evaluate", async (req: Request, res: Response) => {
    try {
      const { jobId, candidateIds, topN = 10 } = req.body;
      const employerId = (req as any).session?.userId || "";

      if (!jobId) {
        return res.status(400).json({ error: "jobId is required" });
      }

      const job = await storage.getJobPostingById(jobId);
      if (!job) {
        return res.status(404).json({ error: "Job posting not found" });
      }

      const allProfiles = await storage.getAllTalentProfiles();
      
      let candidatesToEvaluate = allProfiles;
      if (candidateIds && candidateIds.length > 0) {
        candidatesToEvaluate = allProfiles.filter((p: any) => 
          candidateIds.includes(p.profile.userId)
        );
      }

      if (candidatesToEvaluate.length === 0) {
        return res.json({
          success: true,
          matches: [],
          message: "No candidates found to evaluate",
          weights: DETERMINISTIC_WEIGHTS,
          scoringMethod: 'deterministic',
        });
      }

      let results: CandidateMatchResult[];
      let scoringMethod = 'deterministic';

      const jobForAI = {
        id: job.id,
        title: job.title,
        company: job.companyName || '',
        required_skills: {
          technical_skills: job.requiredSkills || [],
          software_proficiency: [],
          certifications: [],
        },
        required_experience: {
          years_experience: job.requiredExperience || 0,
          disciplines: (job as any).discipline ? [(job as any).discipline] : [],
          project_types: [],
          seniority_level: job.seniority || '',
        },
        cultural_fit: {
          work_style: job.workMode || '',
          values: [],
          preferences: [],
          archetype: typeof job.cultureFit === 'string' ? job.cultureFit : '',
        },
        location: job.location || '',
        salary_min: job.salaryMin ?? undefined,
        salary_max: job.salaryMax ?? undefined,
        remote_allowed: job.workMode === 'remote' || job.workMode === 'hybrid',
      };

      const isAvailable = await deterministicMatchingService.isAvailable();
      
      if (isAvailable) {
        const talentsForAI = await Promise.all(
          candidatesToEvaluate.map(async (item: any) => {
            const twin = item.talentData?.careerDigitalTwin || {};
            const culturalAssessment = await storage.getCulturalAssessmentByUserId(item.profile.userId);
            
            const skills = twin.technical_skills || twin.skills || {};
            const experience = twin.work_experience || [];
            let totalYears = 0;
            if (Array.isArray(experience)) {
              for (const exp of experience) {
                if (exp.duration_years) totalYears += exp.duration_years;
              }
            }
            
            return {
              id: item.profile.id,
              full_name: item.profile.fullName || twin.personal_info?.full_name || '',
              email: item.profile.email || '',
              skills: {
                technical_skills: skills.primary_skills || [],
                software_proficiency: skills.software || [],
                certifications: skills.certifications || [],
              },
              experience: {
                years_experience: totalYears || item.talentData?.yearsExperience || 0,
                disciplines: twin.discipline ? [twin.discipline] : [],
                project_types: skills.project_types || [],
                seniority_level: twin.seniority_level || '',
              },
              culture: {
                work_style: typeof culturalAssessment?.workPersonality === 'string' 
                  ? culturalAssessment.workPersonality 
                  : '',
                values: Array.isArray(culturalAssessment?.motivationDrivers) 
                  ? culturalAssessment.motivationDrivers 
                  : [],
                preferences: [],
                archetype: typeof twin.cultural_fit?.archetype === 'string' 
                  ? twin.cultural_fit.archetype 
                  : (typeof culturalAssessment?.teamBehavior === 'string' ? culturalAssessment.teamBehavior : ''),
              },
              location: twin.personal_info?.location || '',
              salary_expectation_min: twin.salary_expectations?.minimum,
              salary_expectation_max: twin.salary_expectations?.maximum,
            };
          })
        );

        const deterministicResults = await deterministicMatchingService.rankCandidates(
          talentsForAI,
          jobForAI,
          topN,
          true
        );

        results = deterministicResults.matches.map((match: DeterministicMatchResult) => {
          const profile = candidatesToEvaluate.find((c: any) => c.profile.id === match.talent_id);
          return {
            candidateId: profile?.profile?.userId || match.talent_id,
            candidateName: profile?.profile?.fullName || 'Unknown',
            profileId: match.talent_id,
            totalScore: match.score.total_score,
            scoreBreakdown: {
              technical_skills: { score: match.score.skills_score, justification: match.match_reasons[0] || '' },
              experience_relevance: { score: match.score.experience_score, justification: match.match_reasons[1] || '' },
              culture_fit: { score: match.score.culture_score, justification: match.match_reasons[2] || '' },
              career_goals: { score: match.score.constraints_score, justification: match.match_reasons[3] || '' },
            },
            matchedAt: new Date().toISOString(),
          };
        });
      } else {
        console.log('[Matching] Deterministic Python service not available, using Node.js fallback...');
        
        await deterministicMatchingService.start();
        
        scoringMethod = 'deterministic_fallback';
        results = await Promise.all(candidatesToEvaluate.map(async (item: any) => {
          const profile = item.profile;
          const talentData = item.talentData;
          const culturalAssessment = item.culturalAssessment;
          const twin = (talentData?.careerDigitalTwin as any) || {};
          
          const skills = twin.technical_skills || twin.skills || {};
          const experience = twin.work_experience || [];
          let totalYears = 0;
          if (Array.isArray(experience)) {
            for (const exp of experience) {
              if (exp.duration_years) totalYears += exp.duration_years;
            }
          }
          
          const talentForAI = {
            id: profile.id,
            full_name: profile.fullName || twin.personal_info?.full_name || '',
            skills: {
              technical_skills: skills.primary_skills || [],
              software_proficiency: skills.software || [],
            },
            experience: {
              years_experience: totalYears || talentData?.yearsExperience || 0,
            },
            location: twin.personal_info?.location || '',
          };
          
          const verifiedSkills = await getVerifiedSkillsForProfile(profile.id);
          const fallbackResult = calculateNodeJSDeterministicScore(talentForAI, jobForAI, verifiedSkills);
          
          return {
            candidateId: profile.userId,
            candidateName: profile.fullName || 'Unknown',
            profileId: profile.id,
            totalScore: fallbackResult.score.total_score,
            scoreBreakdown: {
              technical_skills: { score: fallbackResult.score.skills_score, justification: fallbackResult.match_reasons[0] || '' },
              experience_relevance: { score: fallbackResult.score.experience_score, justification: '' },
              culture_fit: { score: fallbackResult.score.culture_score, justification: '' },
              career_goals: { score: fallbackResult.score.constraints_score, justification: '' },
            },
            matchedAt: new Date().toISOString(),
          };
        }));
      }

      const topResults = results.slice(0, topN);

      for (const result of topResults) {
        try {
          await storage.createAiMatchResult({
            talentId: result.profileId,
            jobId: jobId,
            matchScore: result.totalScore,
            confidenceScore: Math.round(result.totalScore),
            missingSkills: [],
            riskFactors: [],
            explanation: JSON.stringify(result.scoreBreakdown),
          });
        } catch (e) {
          console.error("Failed to cache match result:", e);
        }
      }

      res.json({
        success: true,
        jobId,
        jobTitle: job.title,
        matches: topResults,
        totalEvaluated: candidatesToEvaluate.length,
        weights: DETERMINISTIC_WEIGHTS,
        scoringMethod,
        evaluatedAt: new Date().toISOString(),
      });

    } catch (error: any) {
      console.error("Matching error:", error);
      res.status(500).json({ error: "AI matching failed", details: error.message });
    }
  });

  // GET /api/employer/matches/cached - Get cached match results for a job
  app.get("/api/employer/matches/cached/:jobId", async (req: Request, res: Response) => {
    try {
      const { jobId } = req.params;
      
      const cachedResults = await storage.getAiMatchResultsByJob(jobId);
      
      const enrichedResults = await Promise.all(cachedResults.map(async (result) => {
        const profile = await storage.getProfileById(result.talentId);
        const talentData = await storage.getTalentDataByProfileId(result.talentId);
        
        return {
          candidateId: profile?.userId,
          candidateName: profile?.fullName || "Unknown",
          profileId: result.talentId,
          totalScore: result.matchScore,
          scoreBreakdown: result.explanation ? JSON.parse(result.explanation) : null,
          matchedAt: result.createdAt,
        };
      }));

      res.json({
        success: true,
        jobId,
        matches: enrichedResults.sort((a, b) => b.totalScore - a.totalScore),
        fromCache: true,
      });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch cached matches", details: error.message });
    }
  });

  // POST /api/employer/matches/single - Evaluate a single candidate using Python deterministic service
  // CRITICAL: All scoring MUST go through the Python deterministic service
  app.post("/api/employer/matches/single", async (req: Request, res: Response) => {
    try {
      const { jobId, candidateProfileId } = req.body;

      if (!jobId || !candidateProfileId) {
        return res.status(400).json({ error: "jobId and candidateProfileId are required" });
      }

      const job = await storage.getJobPostingById(jobId);
      if (!job) {
        return res.status(404).json({ error: "Job posting not found" });
      }

      const profile = await storage.getProfileById(candidateProfileId);
      const talentData = await storage.getTalentDataByProfileId(candidateProfileId);
      
      if (!profile) {
        return res.status(404).json({ error: "Candidate not found" });
      }

      let useFallback = false;
      const isAvailable = await deterministicMatchingService.isAvailable();
      if (!isAvailable) {
        const started = await deterministicMatchingService.start();
        if (!started) {
          console.log('[Matching] Python AI layer unavailable for single match, using Node.js fallback');
          useFallback = true;
        }
      }

      const twin = (talentData?.careerDigitalTwin as any) || {};
      const culturalAssessment = await storage.getCulturalAssessmentByUserId(profile.userId);
      
      const skills = twin.technical_skills || twin.skills || {};
      const experience = twin.work_experience || [];
      let totalYears = 0;
      if (Array.isArray(experience)) {
        for (const exp of experience) {
          if (exp.duration_years) totalYears += exp.duration_years;
        }
      }
      
      const talentForAI = {
        id: candidateProfileId,
        full_name: profile.fullName || twin.personal_info?.full_name || '',
        email: profile.email || '',
        skills: {
          technical_skills: skills.primary_skills || [],
          software_proficiency: skills.software || [],
          certifications: skills.certifications || [],
        },
        experience: {
          years_experience: totalYears || talentData?.yearsExperience || 0,
          disciplines: twin.discipline ? [twin.discipline] : [],
          project_types: skills.project_types || [],
          seniority_level: twin.seniority_level || '',
        },
        culture: {
          work_style: typeof culturalAssessment?.workPersonality === 'string' ? culturalAssessment.workPersonality : '',
          values: Array.isArray(culturalAssessment?.motivationDrivers) ? culturalAssessment.motivationDrivers : [],
          preferences: [],
          archetype: typeof twin.cultural_fit?.archetype === 'string' ? twin.cultural_fit.archetype : '',
        },
        location: twin.personal_info?.location || '',
        salary_expectation_min: twin.salary_expectations?.minimum,
        salary_expectation_max: twin.salary_expectations?.maximum,
      };
      
      const jobForAI = {
        id: job.id,
        title: job.title,
        company: job.companyName || '',
        required_skills: {
          technical_skills: job.requiredSkills || [],
          software_proficiency: [],
          certifications: [],
        },
        required_experience: {
          years_experience: job.requiredExperience || 0,
          disciplines: (job as any).discipline ? [(job as any).discipline] : [],
          project_types: [],
          seniority_level: job.seniority || '',
        },
        cultural_fit: {
          work_style: job.workMode || '',
          values: [],
          preferences: [],
          archetype: typeof job.cultureFit === 'string' ? job.cultureFit : '',
        },
        location: job.location || '',
        salary_min: job.salaryMin ?? undefined,
        salary_max: job.salaryMax ?? undefined,
        remote_allowed: job.workMode === 'remote' || job.workMode === 'hybrid',
      };
      
      const verifiedSkills = await getVerifiedSkillsForProfile(candidateProfileId);
      
      let matchResult;
      if (useFallback) {
        matchResult = calculateNodeJSDeterministicScore(talentForAI, jobForAI, verifiedSkills);
      } else {
        matchResult = await deterministicMatchingService.match(talentForAI, jobForAI, true);
      }
      
      const result = {
        candidateId: profile.userId,
        candidateName: profile.fullName || twin.personal_info?.full_name || 'Unknown',
        profileId: profile.id,
        totalScore: matchResult.score.total_score,
        scoreBreakdown: {
          technical_skills: { score: matchResult.score.skills_score, justification: matchResult.match_reasons[0] || '' },
          experience_relevance: { score: matchResult.score.experience_score, justification: matchResult.match_reasons[1] || '' },
          culture_fit: { score: matchResult.score.culture_score, justification: matchResult.match_reasons[2] || '' },
          career_goals: { score: matchResult.score.constraints_score, justification: matchResult.match_reasons[3] || '' },
        },
        matchingSkills: [],
        missingSkills: [],
        matchedAt: new Date().toISOString(),
      };

      res.json({
        success: true,
        job: { id: job.id, title: job.title },
        evaluation: result,
        weights: DETERMINISTIC_WEIGHTS,
        scoringMethod: useFallback ? 'deterministic_fallback' : 'deterministic',
        fallbackUsed: useFallback,
      });

    } catch (error: any) {
      console.error("Single candidate evaluation error:", error);
      res.status(500).json({ error: "Evaluation failed", details: error.message });
    }
  });

  // ==========================================
  // AI LAYER STATUS ENDPOINTS
  // ==========================================

  // GET /api/ai/layer/health - Check if deterministic AI layer is running
  app.get("/api/ai/layer/health", async (req: Request, res: Response) => {
    try {
      const isAvailable = await deterministicMatchingService.isAvailable();
      
      if (isAvailable) {
        try {
          const config = await deterministicMatchingService.getConfig();
          const stats = await deterministicMatchingService.getStats();
          
          res.json({
            status: "healthy",
            available: true,
            scoringMethod: "deterministic",
            config,
            stats,
            weights: DETERMINISTIC_WEIGHTS,
            timestamp: new Date().toISOString(),
          });
        } catch (e) {
          res.json({
            status: "healthy",
            available: true,
            scoringMethod: "deterministic",
            weights: DETERMINISTIC_WEIGHTS,
            timestamp: new Date().toISOString(),
          });
        }
      } else {
        res.json({
          status: "fallback_active",
          available: false,
          fallback: "nodejs_deterministic",
          fallbackDescription: "Python AI layer unavailable, using Node.js deterministic scoring",
          weights: DETERMINISTIC_WEIGHTS,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error: any) {
      res.status(500).json({ 
        status: "error", 
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // POST /api/ai/layer/start - Start the deterministic AI layer
  app.post("/api/ai/layer/start", async (req: Request, res: Response) => {
    try {
      const started = await deterministicMatchingService.start();
      
      res.json({
        success: started,
        status: started ? "started" : "failed",
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(500).json({ 
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  });
}
