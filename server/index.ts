import express, { type Request, Response, NextFunction } from "express";
import { spawn } from "child_process";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import http from "http";

const isDev = process.env.NODE_ENV !== "production";
const uvicornArgs = isDev
  ? ["-m", "uvicorn", "backend.app:app", "--host", "127.0.0.1", "--port", "8000", "--reload"]
  : ["-m", "uvicorn", "backend.app:app", "--host", "127.0.0.1", "--port", "8000", "--workers", "1"];

const fastapi = spawn("python", uvicornArgs, {
  stdio: ["ignore", "pipe", "pipe"],
  cwd: process.cwd(),
});
fastapi.stdout?.on("data", (data: Buffer) => log(`[FastAPI] ${data.toString().trim()}`));
fastapi.stderr?.on("data", (data: Buffer) => log(`[FastAPI] ${data.toString().trim()}`));
fastapi.on("exit", (code) => log(`[FastAPI] exited with code ${code}`));
process.on("exit", () => fastapi.kill());

function waitForFastAPI(maxRetries = 30, interval = 1000): Promise<void> {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      const req = http.get("http://127.0.0.1:8000/api/health", (res) => {
        if (res.statusCode === 200) {
          log("[FastAPI] Backend is ready");
          resolve();
        } else if (attempts < maxRetries) {
          setTimeout(check, interval);
        } else {
          reject(new Error("FastAPI did not start in time"));
        }
      });
      req.on("error", () => {
        if (attempts < maxRetries) {
          setTimeout(check, interval);
        } else {
          reject(new Error("FastAPI did not start in time"));
        }
      });
      req.end();
    };
    check();
  });
}

const app = express();

app.set('trust proxy', 1);

app.get('/health', (_req, res) => {
  res.status(200).json({ 
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res, next) => {
  if (req.headers['user-agent']?.includes('health') || 
      req.headers['x-replit-deployment-health-check']) {
    return res.status(200).send('OK');
  }
  next();
});

app.use('/uploads', express.static('uploads'));

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });

  waitForFastAPI(30, 1000).catch((err) => {
    log(`[FastAPI] Warning: ${err.message}`);
  });
})();
