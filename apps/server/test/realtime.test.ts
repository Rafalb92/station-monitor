import http from "node:http";
import type { AddressInfo } from "node:net";
import { io as connectSocket, type Socket } from "socket.io-client";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  VariableChangedEvent,
} from "@station-monitor/shared";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { createSocketServer, type AppServer } from "../src/realtime/socket.js";
import { resetDatabase } from "./helpers/database.js";

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let httpServer: http.Server;
let io: AppServer;
let serverUrl: string;
const clients: ClientSocket[] = [];

function connect(auth: Record<string, unknown>): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const socket: ClientSocket = connectSocket(serverUrl, {
      auth,
      reconnection: false,
      transports: ["websocket"],
    });
    clients.push(socket);
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

function nextVariableChange(
  socket: ClientSocket,
): Promise<VariableChangedEvent> {
  return new Promise((resolve) => socket.once("variable:changed", resolve));
}

function waitForPresence(
  socket: ClientSocket,
  predicate: (stationIds: number[]) => boolean,
): Promise<number[]> {
  return new Promise((resolve) => {
    const listener = (stationIds: number[]) => {
      if (predicate(stationIds)) {
        socket.off("stations:presence", listener);
        resolve(stationIds);
      }
    };
    socket.on("stations:presence", listener);
  });
}

beforeAll(async () => {
  // Real HTTP + Socket.IO server on a random free port.
  httpServer = http.createServer(createApp());
  io = createSocketServer(httpServer);
  await new Promise<void>((resolve) =>
    httpServer.listen(0, "127.0.0.1", resolve),
  );
  const { port } = httpServer.address() as AddressInfo;
  serverUrl = `http://127.0.0.1:${port}`;
});

beforeEach(resetDatabase);

afterEach(() => {
  clients.splice(0).forEach((client) => client.disconnect());
});

afterAll(async () => {
  await new Promise<void>((resolve) => io.close(() => resolve()));
  await prisma.$disconnect();
});

describe("realtime variable updates", () => {
  it("broadcasts a change from one station to every client", async () => {
    const dashboard = await connect({ role: "dashboard" });
    const stationA = await connect({ role: "station", stationId: 1 });
    const stationB = await connect({ role: "station", stationId: 2 });

    const receivedByStationB = nextVariableChange(stationB);
    const receivedByDashboard = nextVariableChange(dashboard);

    const ack = await stationA.emitWithAck("variable:update", {
      key: "pressure",
      value: 6,
    });

    expect(ack).toMatchObject({
      ok: true,
      data: { change: { newValue: 6, stationId: 1 } },
    });
    expect((await receivedByStationB).change).toMatchObject({
      oldValue: 4.2,
      newValue: 6,
      stationId: 1,
    });
    expect((await receivedByDashboard).variable.value).toBe(6);
  });

  it("returns a validation error to the sender and saves nothing", async () => {
    const station = await connect({ role: "station", stationId: 1 });

    const ack = await station.emitWithAck("variable:update", {
      key: "pressure",
      value: 50,
    });

    expect(ack).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
    expect(await prisma.variableChange.count()).toBe(0);
  });

  it("does not allow dashboards to change values", async () => {
    const dashboard = await connect({ role: "dashboard" });

    const ack = await dashboard.emitWithAck("variable:update", {
      key: "pressure",
      value: 3,
    });

    expect(ack).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
  });

  it("rejects clients with an invalid handshake", async () => {
    await expect(
      connect({ role: "station", stationId: "abc" }),
    ).rejects.toThrow("INVALID_HANDSHAKE");
  });

  it("reports online stations to dashboards", async () => {
    const dashboard = await connect({ role: "dashboard" });
    const stationOnline = waitForPresence(dashboard, (ids) => ids.includes(7));

    await connect({ role: "station", stationId: 7 });

    expect(await stationOnline).toEqual([7]);
  });
});
