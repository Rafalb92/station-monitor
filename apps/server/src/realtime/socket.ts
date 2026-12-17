import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import {
  handshakeAuthSchema,
  type ClientToServerEvents,
  type HandshakeAuth,
  type ServerToClientEvents,
} from "@station-monitor/shared";
import { prisma } from "../db/prisma.js";
import { stationsRepository } from "../modules/stations/stations.repository.js";
import { registerVariableHandlers } from "./variable.handlers.js";

type InterServerEvents = Record<string, never>;
type SocketData = HandshakeAuth;

export type AppServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;
export type AppSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export const ROOMS = {
  stations: "stations",
  dashboards: "dashboards",
} as const;

/** Unique, sorted numbers of stations that have at least one open connection. */
async function getOnlineStationIds(io: AppServer): Promise<number[]> {
  const sockets = await io.in(ROOMS.stations).fetchSockets();
  const ids = new Set<number>();

  for (const socket of sockets) {
    if (socket.data.role === "station") {
      ids.add(socket.data.stationId);
    }
  }

  return [...ids].sort((a, b) => a - b);
}

async function broadcastPresence(io: AppServer) {
  io.to(ROOMS.dashboards).emit(
    "stations:presence",
    await getOnlineStationIds(io),
  );
}

export function createSocketServer(httpServer: HttpServer): AppServer {
  const io: AppServer = new Server(httpServer);

  // Identify every client before the connection is accepted.
  io.use((socket, next) => {
    const parsed = handshakeAuthSchema.safeParse(socket.handshake.auth);

    if (!parsed.success) {
      next(new Error("INVALID_HANDSHAKE"));
      return;
    }

    socket.data = parsed.data;
    next();
  });

  io.on("connection", (socket) => {
    const { data } = socket;

    if (data.role === "station") {
      void socket.join(ROOMS.stations);

      stationsRepository
        .touch(prisma, data.stationId)
        .catch((error: unknown) =>
          console.error("Failed to register station", error),
        );

      void broadcastPresence(io);

      // By the time 'disconnect' fires the socket has already left its rooms.
      socket.on("disconnect", () => {
        void broadcastPresence(io);
      });
    } else {
      void socket.join(ROOMS.dashboards);
      void getOnlineStationIds(io).then((ids) =>
        socket.emit("stations:presence", ids),
      );
    }

    registerVariableHandlers(io, socket);
  });

  return io;
}
