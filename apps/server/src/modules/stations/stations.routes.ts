import { Router } from "express";
import { listStations } from "./stations.service.js";

export const stationsRouter = Router();

stationsRouter.get("/stations", async (_req, res) => {
  res.json(await listStations());
});
