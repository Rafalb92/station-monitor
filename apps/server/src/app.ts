import fs from "node:fs";
import path from "node:path";
import compression from "compression";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { healthRouter } from "./modules/health/health.routes.js";
import { historyRouter } from "./modules/history/history.routes.js";
import { stationsRouter } from "./modules/stations/stations.routes.js";
import { variablesRouter } from "./modules/variables/variables.routes.js";

// Built frontend (apps/web/dist). The same relative path works from src/ (tsx) and dist/ (node).
const WEB_DIST_DIR = path.resolve(import.meta.dirname, "../../web/dist");
const WEB_INDEX_FILE = path.join(WEB_DIST_DIR, "index.html");

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(compression());
  app.use(express.json());

  app.use("/api", healthRouter);
  app.use("/api", variablesRouter);
  app.use("/api", historyRouter);
  app.use("/api", stationsRouter);

  // Unknown API routes return JSON instead of the web app.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  if (fs.existsSync(WEB_INDEX_FILE)) {
    serveWebApp(app);
    console.log(`Serving web app from ${WEB_DIST_DIR}`);
  }

  // Central error handler - Express 5 forwards rejected promises from async handlers here.
  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error(error);
      res.status(500).json({ error: "Internal server error" });
    },
  );

  return app;
}

function serveWebApp(app: Express) {
  app.use(
    express.static(WEB_DIST_DIR, {
      // index.html is served by the fallback below with its own cache headers.
      index: false,
      setHeaders(res, filePath) {
        // Vite puts a content hash in asset file names, so they can be cached forever.
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    }),
  );

  // Client-side routes (/stacja/3, /dashboard) get index.html and are resolved by Vue Router.
  app.get("/{*splat}", (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(WEB_INDEX_FILE);
  });
}
