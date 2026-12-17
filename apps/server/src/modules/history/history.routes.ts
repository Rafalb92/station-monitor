import { Router } from "express";
import { historyQuerySchema } from "@station-monitor/shared";
import { getHistoryPage } from "./history.service.js";

export const historyRouter = Router();

// GET /api/history?variable=pressure&station=3&limit=50&before=120
historyRouter.get("/history", async (req, res) => {
  const parsed = historyQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid query",
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  res.json(await getHistoryPage(parsed.data));
});
