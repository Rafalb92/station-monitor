import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  HandshakeAuth,
  ServerToClientEvents,
} from "@station-monitor/shared";

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Connects to the same origin the page was served from. */
export function createSocket(auth: HandshakeAuth): AppSocket {
  return io({ auth });
}
