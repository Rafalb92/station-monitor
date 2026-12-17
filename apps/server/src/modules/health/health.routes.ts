import { Router } from "express";
import { prisma } from "../../db/prisma.js";

export const healthRouter = Router();

// Lightweight liveness check for the uptime monitor - must never touch the database.
healthRouter.get("/ping", (_req, res) => {
  res.json({ pong: true });
});

// Readiness check - verifies the database connection.
healthRouter.get("/health", async (_req, res) => {
  const startedAt = performance.now();

  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "ok",
      database: "up",
      databaseLatencyMs: Math.round(performance.now() - startedAt),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check failed", error);

    res.status(503).json({
      status: "degraded",
      database: "down",
      timestamp: new Date().toISOString(),
    });
  }
});
