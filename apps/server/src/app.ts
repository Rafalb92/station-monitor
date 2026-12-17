import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { healthRouter } from "./modules/health/health.routes.js";
import { historyRouter } from "./modules/history/history.routes.js";
import { stationsRouter } from "./modules/stations/stations.routes.js";
import { variablesRouter } from "./modules/variables/variables.routes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json());

  app.use("/api", healthRouter);
  app.use("/api", variablesRouter);
  app.use("/api", historyRouter);
  app.use("/api", stationsRouter);

  // Unknown API routes return JSON instead of an HTML page.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Central error handler - Express 5 forwards rejected promises from async handlers here.
  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error(error);
      res.status(500).json({ error: "Internal server error" });
    },
  );

  return app;
}
