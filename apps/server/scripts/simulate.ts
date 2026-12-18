import { parseArgs } from "node:util";
import { io, type Socket } from "socket.io-client";
import {
  roundToStepPrecision,
  STATION_ID_MAX,
  type ClientToServerEvents,
  type ServerToClientEvents,
  type VariableDto,
} from "@station-monitor/shared";

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

interface Machine {
  stop: () => void;
}

const { values: args } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:3000" },
    stations: { type: "string", default: "3" },
    "first-id": { type: "string", default: "101" },
    interval: { type: "string", default: "4000" },
  },
});

const serverUrl = args.url;
const machineCount = Number(args.stations);
const firstStationId = Number(args["first-id"]);
const intervalMs = Number(args.interval);

if (
  !Number.isInteger(machineCount) ||
  machineCount < 1 ||
  !Number.isInteger(firstStationId) ||
  firstStationId < 1 ||
  firstStationId + machineCount - 1 > STATION_ID_MAX ||
  !Number.isFinite(intervalMs) ||
  intervalMs < 200
) {
  console.error(
    "Invalid arguments. Example: --stations 3 --first-id 101 --interval 4000",
  );
  process.exit(1);
}

/** Latest known state of every variable, kept fresh by live events. */
const variables = new Map<string, VariableDto>();

async function loadVariables() {
  const response = await fetch(new URL("/api/variables", serverUrl));

  if (!response.ok) {
    throw new Error(`Cannot load variables: HTTP ${response.status}`);
  }

  for (const variable of (await response.json()) as VariableDto[]) {
    variables.set(variable.key, variable);
  }
}

/** Random walk that drifts back towards the middle of the allowed range. */
function nextValue({ min, max, step, value }: VariableDto): number {
  const middle = (min + max) / 2;
  const upProbability = 0.5 + ((middle - value) / (max - min)) * 0.8;
  const direction = Math.random() < upProbability ? 1 : -1;
  const steps = 1 + Math.floor(Math.random() * 3);
  const candidate = value + direction * steps * step;

  return roundToStepPrecision(Math.min(max, Math.max(min, candidate)), step);
}

function pickRandomVariable(): VariableDto | undefined {
  const list = [...variables.values()];
  return list[Math.floor(Math.random() * list.length)];
}

function startMachine(stationId: number): Machine {
  const socket: ClientSocket = io(serverUrl, {
    auth: { role: "station", stationId },
  });
  const label = `[machine ${stationId}]`;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function reportChange() {
    const variable = pickRandomVariable();

    if (!variable || !socket.connected) {
      return;
    }

    const value = nextValue(variable);

    try {
      const response = await socket
        .timeout(5000)
        .emitWithAck("variable:update", { key: variable.key, value });

      if (response.ok && response.data) {
        console.log(
          `${label} ${variable.key}: ${variable.value} -> ${value} ${variable.unit}`,
        );
      } else if (!response.ok) {
        console.warn(`${label} rejected: ${response.error.message}`);
      }
    } catch {
      console.warn(`${label} no acknowledgement from server`);
    }
  }

  function scheduleNext() {
    // Random jitter, so machines do not all report at the same moment.
    const delay = intervalMs * (0.5 + Math.random());

    timer = setTimeout(() => {
      void reportChange().finally(scheduleNext);
    }, delay);
  }

  socket.on("connect", () => console.log(`${label} connected`));
  socket.on("disconnect", () => console.log(`${label} disconnected`));
  socket.on("connect_error", (error) =>
    console.warn(`${label} connection error: ${error.message}`),
  );

  // Changes come from every station (machines and manual screens), so keep the state fresh.
  socket.on("variable:changed", ({ variable }) => {
    variables.set(variable.key, variable);
  });

  scheduleNext();

  return {
    stop() {
      clearTimeout(timer);
      socket.disconnect();
    },
  };
}

async function main() {
  await loadVariables();

  const lastStationId = firstStationId + machineCount - 1;
  console.log(
    `Simulating ${machineCount} machines (stations ${firstStationId}-${lastStationId}) ` +
      `against ${serverUrl}, about every ${intervalMs} ms. Press Ctrl+C to stop.`,
  );

  const machines = Array.from({ length: machineCount }, (_, index) =>
    startMachine(firstStationId + index),
  );

  process.on("SIGINT", () => {
    machines.forEach((machine) => machine.stop());
    process.exit(0);
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
