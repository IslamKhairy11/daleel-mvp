import type { Express } from "express";
import { createServer, type Server } from "http";
import { createProxyMiddleware } from "http-proxy-middleware";
import express from "express";
import { sendInvitationEmail } from "./email";

const FASTAPI_PORT = 8000;
const FASTAPI_URL = `http://127.0.0.1:${FASTAPI_PORT}`;

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/email/send-invite", express.json(), async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { invitationId } = req.body;
      if (!invitationId) {
        return res.status(400).json({ error: "Missing invitationId" });
      }

      const [inviteRes, userRes] = await Promise.all([
        fetch(`${FASTAPI_URL}/api/team/invitations`, {
          headers: { Authorization: authHeader }
        }),
        fetch(`${FASTAPI_URL}/api/auth/me`, {
          headers: { Authorization: authHeader }
        })
      ]);

      if (!inviteRes.ok || !userRes.ok) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const user = await userRes.json() as any;
      if (!["admin", "hiring_manager"].includes(user.role)) {
        return res.status(403).json({ error: "Only admins and hiring managers can send invitation emails" });
      }

      const invitations = await inviteRes.json() as any[];
      const invitation = invitations.find((inv: any) => inv.id === invitationId);
      if (!invitation) {
        return res.status(404).json({ error: "Invitation not found in your organization" });
      }

      const baseUrl = process.env.APP_BASE_URL || `${req.protocol}://${req.get("host")}`;
      const inviteLink = `${baseUrl}/join/${invitation.token}`;

      await sendInvitationEmail({
        to: invitation.email,
        inviteeName: invitation.name,
        inviterName: invitation.invited_by_name || "Your team admin",
        organizationName: invitation.organization_name || "your organization",
        role: invitation.role || "section_head",
        inviteLink
      });

      res.json({ success: true, message: "Invitation email sent" });
    } catch (err: any) {
      console.error("[Email Route] Error:", err.message);
      res.status(500).json({ error: "Failed to send invitation email", message: err.message });
    }
  });

  app.use(
    "/api",
    createProxyMiddleware({
      target: FASTAPI_URL,
      changeOrigin: true,
      ws: false,
      pathRewrite: undefined,
      timeout: 30000,
      proxyTimeout: 30000,
      on: {
        proxyReq: (proxyReq, req) => {
          proxyReq.path = "/api" + req.url;
          const originalHost = req.headers["host"] || "";
          const forwardedHost = req.headers["x-forwarded-host"] || originalHost;
          proxyReq.setHeader("x-forwarded-host", forwardedHost);
          proxyReq.setHeader("x-forwarded-proto", req.headers["x-forwarded-proto"] || "https");
        },
        error: (err, _req, res) => {
          console.error("[PROXY] FastAPI connection error:", err.message);
          if (res && "writeHead" in res && typeof res.writeHead === "function") {
            (res as any).writeHead(502, { "Content-Type": "application/json" });
            (res as any).end(
              JSON.stringify({
                error: "Backend service unavailable",
                message: "The API server is starting up. Please try again shortly.",
              })
            );
          }
        },
      },
    })
  );

  app.use("/uploads", (await import("express")).static("uploads"));

  const httpServer = createServer(app);
  return httpServer;
}
