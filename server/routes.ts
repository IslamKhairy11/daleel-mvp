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
        return res.status(400).json({ error: "Missing invitation ID" });
      }

      const detailsRes = await fetch(`http://127.0.0.1:${FASTAPI_PORT}/api/team/invitations/${invitationId}/details`, {
        headers: { Authorization: authHeader },
      });
      if (!detailsRes.ok) {
        const errData = await detailsRes.json().catch(() => ({ detail: "Invalid invitation" }));
        return res.status(detailsRes.status).json({ error: errData.detail || "Failed to validate invitation" });
      }
      const inv = await detailsRes.json() as any;

      const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost:5000";
      const proto = req.headers["x-forwarded-proto"] || "https";
      const fullLink = `${proto}://${host}/join/${inv.token}`;

      const result = await sendInvitationEmail({
        to: inv.email,
        inviteeName: inv.name || "Team Member",
        inviterName: inv.inviter_name || "Your team",
        organizationName: inv.organization_name || "Your Organization",
        role: inv.role || "section_head",
        inviteLink: fullLink,
      });
      res.json({ success: true, id: result?.id });
    } catch (err: any) {
      console.error("[Email] Error:", err.message);
      res.status(500).json({ error: err.message || "Failed to send email" });
    }
  });

  app.use(
    "/api",
    createProxyMiddleware({
      target: FASTAPI_URL,
      changeOrigin: true,
      ws: false,
      pathRewrite: undefined,
      timeout: 120000,
      proxyTimeout: 120000,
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
