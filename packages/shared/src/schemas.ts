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

// Every socket client must identify itself when connecting.
export const handshakeAuthSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("station"), stationId: stationIdSchema }),
  z.object({ role: z.literal("dashboard") }),
]);

export type HandshakeAuth = z.infer<typeof handshakeAuthSchema>;
export type ClientRole = HandshakeAuth["role"];

export const HISTORY_LIMIT_DEFAULT = 100;
export const HISTORY_LIMIT_MAX = 500;

// Query string of GET /api/history - every value arrives as text and is coerced.
export const historyQuerySchema = z.object({
  variable: variableKeySchema.optional(),
  station: stationIdSchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(HISTORY_LIMIT_MAX)
    .default(HISTORY_LIMIT_DEFAULT),
  before: z.coerce.number().int().positive().optional(),
});

export type HistoryQuery = z.infer<typeof historyQuerySchema>;
