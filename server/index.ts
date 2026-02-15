import express, { type Request, Response, NextFunction } from "express";
import { spawn } from "child_process";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import http from "http";

const isDev = process.env.NODE_ENV !== "production";
const uvicornArgs = isDev
  ? ["-m", "uvicorn", "backend.app:app", "--host", "127.0.0.1", "--port", "8000", "--reload"]
  : ["-m", "uvicorn", "backend.app:app", "--host", "127.0.0.1", "--port", "8000", "--workers", "1"];

let fastapiReady = false;

const fastapi = spawn("python", uvicornArgs, {
  stdio: ["ignore", "pipe", "pipe"],
  cwd: process.cwd(),
});
fastapi.stdout?.on("data", (data: Buffer) => {
  const msg = data.toString().trim();
  log(`[FastAPI] ${msg}`);
  if (msg.includes("Application startup complete")) {
    fastapiReady = true;
    log("[FastAPI] Backend is ready (detected from stdout)");
  }
});
fastapi.stderr?.on("data", (data: Buffer) => {
  const msg = data.toString().trim();
  log(`[FastAPI] ${msg}`);
  if (msg.includes("Application startup complete")) {
    fastapiReady = true;
    log("[FastAPI] Backend is ready (detected from stderr)");
  }
});
fastapi.on("exit", (code) => {
  log(`[FastAPI] exited with code ${code}`);
  fastapiReady = false;
  if (!isDev) {
    log("[FastAPI] Restarting backend...");
    setTimeout(() => {
      const restart = spawn("python", uvicornArgs, {
        stdio: ["ignore", "pipe", "pipe"],
        cwd: process.cwd(),
      });
      restart.stdout?.on("data", (d: Buffer) => {
        const m = d.toString().trim();
        log(`[FastAPI] ${m}`);
        if (m.includes("Application startup complete")) {
          fastapiReady = true;
        }
      });
      restart.stderr?.on("data", (d: Buffer) => {
        const m = d.toString().trim();
        log(`[FastAPI] ${m}`);
        if (m.includes("Application startup complete")) {
          fastapiReady = true;
        }
      });
      restart.on("exit", (c) => {
        log(`[FastAPI] Restarted process exited with code ${c}`);
        fastapiReady = false;
      });
      process.on("exit", () => restart.kill());
    }, 2000);
  }
});
process.on("exit", () => fastapi.kill());

function waitForFastAPI(maxRetries = 60, interval = 500): Promise<void> {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      if (fastapiReady) {
        resolve();
        return;
      }
      const req = http.get("http://127.0.0.1:8000/api/health", (res) => {
        if (res.statusCode === 200) {
          fastapiReady = true;
          log("[FastAPI] Backend is ready (health check)");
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

app.get('/health', async (_req, res) => {
  if (!fastapiReady) {
    try {
      await waitForFastAPI(10, 500);
    } catch {
      return res.status(503).json({ status: 'starting', message: 'Backend is starting up' });
    }
  }
  res.status(200).json({ 
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res, next) => {
  if (req.headers['user-agent']?.includes('health') || 
      req.headers['x-replit-deployment-health-check']) {
    if (!fastapiReady) {
      return res.status(503).send('Starting');
    }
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

  if (!isDev) {
    log("[FastAPI] Waiting for backend to be ready before accepting traffic...");
    try {
      await waitForFastAPI(60, 500);
      log("[FastAPI] Backend ready, starting server");
    } catch (err: any) {
      log(`[FastAPI] Warning: ${err.message} - starting server anyway`);
    }
  }

  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });

  if (isDev) {
    waitForFastAPI(60, 500).catch((err) => {
      log(`[FastAPI] Warning: ${err.message}`);
    });
  }
})();
