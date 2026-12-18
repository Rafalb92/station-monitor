import { computed, onBeforeUnmount, ref } from "vue";
import {
  nextSimulatedValue,
  SIMULATED_STATION_FIRST_ID,
} from "@station-monitor/shared";
import { createSocket, type AppSocket } from "@/lib/socket";
import { useVariablesStore } from "@/stores/variables";

const MACHINE_COUNT = 3;
const REPORT_INTERVAL_MS = 3000;
const ACK_TIMEOUT_MS = 5000;
const DURATION_MS = 3 * 60 * 1000;

export const SIMULATION_DESCRIPTION =
  `${MACHINE_COUNT} wirtualne maszyny (stacje ${SIMULATED_STATION_FIRST_ID}–` +
  `${SIMULATED_STATION_FIRST_ID + MACHINE_COUNT - 1}) przez ${DURATION_MS / 60_000} minuty.`;

/**
 * Demo-only: runs simulated machines inside this browser tab.
 * Each machine is a real Socket.IO client, so the server treats it like any other station.
 * Everything stops after DURATION_MS, on stop() or when the page is left.
 */
export function useMachineSimulation() {
  const store = useVariablesStore();
  const isRunning = ref(false);
  const remainingMs = ref(0);

  let sockets: AppSocket[] = [];
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  let countdown: ReturnType<typeof setInterval> | undefined;

  const remainingLabel = computed(() => {
    const totalSeconds = Math.ceil(remainingMs.value / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  });

  async function reportChange(socket: AppSocket) {
    // Values come from the dashboard store, which is kept fresh by live events.
    const variable =
      store.variables[Math.floor(Math.random() * store.variables.length)];

    if (!variable || !socket.connected) {
      return;
    }

    try {
      await socket
        .timeout(ACK_TIMEOUT_MS)
        .emitWithAck("variable:update", {
          key: variable.key,
          value: nextSimulatedValue(variable),
        });
    } catch {
      // No acknowledgement in time - the next report simply tries again.
    }
  }

  function scheduleNext(stationId: number, socket: AppSocket) {
    const delay = REPORT_INTERVAL_MS * (0.5 + Math.random());

    const timer = setTimeout(() => {
      void reportChange(socket).finally(() => {
        if (isRunning.value) {
          scheduleNext(stationId, socket);
        }
      });
    }, delay);

    timers.set(stationId, timer);
  }

  function start() {
    if (isRunning.value) {
      return;
    }

    isRunning.value = true;
    const endsAt = Date.now() + DURATION_MS;
    remainingMs.value = DURATION_MS;

    for (let index = 0; index < MACHINE_COUNT; index++) {
      const stationId = SIMULATED_STATION_FIRST_ID + index;
      const socket = createSocket({ role: "station", stationId });
      sockets.push(socket);
      scheduleNext(stationId, socket);
    }

    countdown = setInterval(() => {
      remainingMs.value = Math.max(0, endsAt - Date.now());

      if (remainingMs.value === 0) {
        stop();
      }
    }, 1000);
  }

  function stop() {
    isRunning.value = false;
    remainingMs.value = 0;
    clearInterval(countdown);
    timers.forEach((timer) => clearTimeout(timer));
    timers.clear();
    sockets.forEach((socket) => socket.disconnect());
    sockets = [];
  }

  onBeforeUnmount(stop);

  return { isRunning, remainingLabel, start, stop };
}
