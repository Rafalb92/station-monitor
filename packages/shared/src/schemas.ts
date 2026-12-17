import { z } from "zod";

export const STATION_ID_MIN = 1;
export const STATION_ID_MAX = 999;

// Station number comes from the URL, so it arrives as a string and is coerced.
export const stationIdSchema = z.coerce
  .number()
  .int()
  .min(STATION_ID_MIN)
  .max(STATION_ID_MAX);

export const variableKeySchema = z.string().trim().min(1).max(50);

export const variableUpdateSchema = z.object({
  key: variableKeySchema,
  value: z.number(),
});

export type VariableUpdateInput = z.infer<typeof variableUpdateSchema>;
