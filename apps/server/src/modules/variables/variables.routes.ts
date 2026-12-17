import { Router } from "express";
import { listVariables } from "./variables.service.js";

export const variablesRouter = Router();

variablesRouter.get("/variables", async (_req, res) => {
  res.json(await listVariables());
});
