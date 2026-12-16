import { Router } from "express";

export const healthRouter = Router();

// Lightweight liveness check for the uptime monitor - must never touch the database.
healthRouter.get("/ping", (_req, res) => {
  res.json({ pong: true });
});

// Readiness check - the database check is added together with Prisma.
healthRouter.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});
