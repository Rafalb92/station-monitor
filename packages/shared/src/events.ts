import type { VariableUpdateInput } from "./schemas.js";
import type { VariableChangeDto, VariableDto } from "./types.js";

export type ClientRole = "station" | "dashboard";

export interface HandshakeAuth {
  role: ClientRole;
  stationId?: number;
}

export interface ErrorPayload {
  code: string;
  message: string;
}

/** Response passed to Socket.IO acknowledgement callbacks. */
export type AckResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ErrorPayload };

export interface VariableChangedEvent {
  variable: VariableDto;
  change: VariableChangeDto;
}

/** Events emitted by the server and received by browsers. */
export interface ServerToClientEvents {
  "variable:changed": (event: VariableChangedEvent) => void;
  "stations:presence": (stationIds: number[]) => void;
}

/** Events emitted by browsers and handled by the server. */
export interface ClientToServerEvents {
  "variable:update": (
    input: VariableUpdateInput,
    ack: (response: AckResponse<VariableChangedEvent | null>) => void,
  ) => void;
}
