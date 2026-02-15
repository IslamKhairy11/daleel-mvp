import type { Express } from "express";
import { createServer, type Server } from "http";
import { createProxyMiddleware } from "http-proxy-middleware";

const FASTAPI_PORT = 8000;
const FASTAPI_URL = `http://127.0.0.1:${FASTAPI_PORT}`;

export async function registerRoutes(app: Express): Promise<Server> {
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
