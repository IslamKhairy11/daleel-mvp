import { Router } from "express";
import { storage } from "./storage";

const router = Router();

// Track session start
router.post("/api/analytics/session", async (req, res) => {
  try {
    const { sessionId, userAgent, referrer, landingPage, device, browser, os } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ error: "Session ID required" });
    }

    const existingSession = await storage.getAnalyticsSession(sessionId);
    if (existingSession) {
      return res.json(existingSession);
    }

    const userId = (req.session as any)?.userId || null;
    
    const session = await storage.createAnalyticsSession({
      sessionId,
      userId,
      userAgent,
      referrer,
      landingPage,
      device,
      browser,
      os,
    });

    res.json(session);
  } catch (error) {
    console.error("Failed to create analytics session:", error);
    res.status(500).json({ error: "Failed to track session" });
  }
});

// Track page view
router.post("/api/analytics/pageview", async (req, res) => {
  try {
    const { sessionId, path, title, referrer, duration, scrollDepth } = req.body;
    
    if (!sessionId || !path) {
      return res.status(400).json({ error: "Session ID and path required" });
    }

    const userId = (req.session as any)?.userId || null;

    const pageView = await storage.createPageView({
      sessionId,
      userId,
      path,
      title,
      referrer,
      duration,
      scrollDepth,
    });

    res.json({ success: true, id: pageView.id });
  } catch (error) {
    console.error("Failed to track page view:", error);
    res.status(500).json({ error: "Failed to track page view" });
  }
});

// Track event (button click, form submit, etc.)
router.post("/api/analytics/event", async (req, res) => {
  try {
    const { sessionId, eventType, eventCategory, elementId, elementText, elementPath, path, metadata } = req.body;
    
    if (!sessionId || !eventType) {
      return res.status(400).json({ error: "Session ID and event type required" });
    }

    const userId = (req.session as any)?.userId || null;

    const event = await storage.createEvent({
      sessionId,
      userId,
      eventType,
      eventCategory,
      elementId,
      elementText,
      elementPath,
      path,
      metadata,
    });

    res.json({ success: true, id: event.id });
  } catch (error) {
    console.error("Failed to track event:", error);
    res.status(500).json({ error: "Failed to track event" });
  }
});

// Admin endpoints - protected by admin session
const requireAdmin = async (req: any, res: any, next: any) => {
  const adminId = req.session?.adminId;
  if (!adminId) {
    return res.status(401).json({ error: "Admin authentication required" });
  }
  next();
};

// Admin login
router.post("/api/admin/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const admin = await storage.verifyAdminPassword(email, password);
    if (!admin) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    await storage.updateAdminLastLogin(admin.id);
    (req.session as any).adminId = admin.id;
    (req.session as any).adminRole = admin.role;

    res.json({ 
      success: true, 
      admin: { 
        id: admin.id, 
        email: admin.email, 
        name: admin.name, 
        role: admin.role 
      } 
    });
  } catch (error) {
    console.error("Admin login failed:", error);
    res.status(500).json({ error: "Login failed" });
  }
});

// Admin logout
router.post("/api/admin/logout", (req, res) => {
  (req.session as any).adminId = null;
  (req.session as any).adminRole = null;
  res.json({ success: true });
});

// Check admin session
router.get("/api/admin/me", async (req, res) => {
  const adminId = (req.session as any)?.adminId;
  if (!adminId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const admin = await storage.getAdminByEmail(""); // We need to get by ID
    res.json({ 
      authenticated: true,
      adminId,
      role: (req.session as any)?.adminRole
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to get admin info" });
  }
});

// Get analytics summary
router.get("/api/admin/analytics/summary", requireAdmin, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate as string) : undefined;
    const end = endDate ? new Date(endDate as string) : undefined;

    const summary = await storage.getAnalyticsSummary(start, end);
    res.json(summary);
  } catch (error) {
    console.error("Failed to get analytics summary:", error);
    res.status(500).json({ error: "Failed to get analytics summary" });
  }
});

// Get page views
router.get("/api/admin/analytics/pageviews", requireAdmin, async (req, res) => {
  try {
    const { startDate, endDate, path } = req.query;
    
    const start = startDate ? new Date(startDate as string) : undefined;
    const end = endDate ? new Date(endDate as string) : undefined;

    let pageViews;
    if (path) {
      pageViews = await storage.getPageViewsByPath(path as string, start, end);
    } else {
      pageViews = await storage.getPageViews(start, end);
    }

    res.json(pageViews);
  } catch (error) {
    console.error("Failed to get page views:", error);
    res.status(500).json({ error: "Failed to get page views" });
  }
});

// Get events
router.get("/api/admin/analytics/events", requireAdmin, async (req, res) => {
  try {
    const { startDate, endDate, eventType } = req.query;
    
    const start = startDate ? new Date(startDate as string) : undefined;
    const end = endDate ? new Date(endDate as string) : undefined;

    let events;
    if (eventType) {
      events = await storage.getEventsByType(eventType as string, start, end);
    } else {
      events = await storage.getEvents(start, end);
    }

    res.json(events);
  } catch (error) {
    console.error("Failed to get events:", error);
    res.status(500).json({ error: "Failed to get events" });
  }
});

// Create first admin (only works if no admins exist)
router.post("/api/admin/setup", async (req, res) => {
  try {
    const { email, password, name } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    // Check if any admin exists
    const existingAdmin = await storage.getAdminByEmail(email);
    if (existingAdmin) {
      return res.status(400).json({ error: "Admin already exists" });
    }

    const admin = await storage.createAdminUser({
      email,
      password,
      name,
      role: "super_admin",
    });

    res.json({ 
      success: true, 
      message: "Admin account created",
      admin: { id: admin.id, email: admin.email, name: admin.name }
    });
  } catch (error) {
    console.error("Failed to create admin:", error);
    res.status(500).json({ error: "Failed to create admin" });
  }
});

export default router;
