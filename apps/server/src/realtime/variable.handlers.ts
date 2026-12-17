import {
  variableUpdateSchema,
  type ErrorPayload,
} from "@station-monitor/shared";
import { DomainError } from "../common/errors.js";
import { applyVariableChange } from "../modules/variables/variables.service.js";
import type { AppServer, AppSocket } from "./socket.js";

/** Expected errors go to the user, unexpected ones are logged and hidden. */
function toErrorPayload(error: unknown): ErrorPayload {
  if (error instanceof DomainError) {
    return { code: error.code, message: error.message };
  }

  console.error("Unexpected realtime error", error);
  return { code: "INTERNAL_ERROR", message: "Unexpected server error" };
}

export function registerVariableHandlers(io: AppServer, socket: AppSocket) {
  socket.on("variable:update", async (input, ack) => {
    // A misbehaving client may omit the callback - never crash because of it.
    const respond = typeof ack === "function" ? ack : () => {};

    if (socket.data.role !== "station") {
      respond({
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: "Only stations can change values",
        },
      });
      return;
    }

    const parsed = variableUpdateSchema.safeParse(input);

    if (!parsed.success) {
      respond({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid payload" },
      });
      return;
    }

    try {
      const result = await applyVariableChange(
        socket.data.stationId,
        parsed.data,
      );

      if (result) {
        io.emit("variable:changed", result);
      }

      respond({ ok: true, data: result });
    } catch (error) {
      respond({ ok: false, error: toErrorPayload(error) });
    }
  });
}
