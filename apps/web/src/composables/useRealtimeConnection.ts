import { onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import type {
  AckResponse,
  HandshakeAuth,
  VariableChangedEvent,
} from "@station-monitor/shared";
import { createSocket, type AppSocket } from "@/lib/socket";
import { useVariablesStore } from "@/stores/variables";

export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "rejected";

interface RealtimeOptions {
  /** Called after every (re)connect - reload page-specific data here. */
  onConnect?: () => void;
  onVariableChanged?: (event: VariableChangedEvent) => void;
  onPresenceChanged?: (stationIds: number[]) => void;
}

const ACK_TIMEOUT_MS = 5000;

export function useRealtimeConnection(
  auth: HandshakeAuth,
  options: RealtimeOptions = {},
) {
  const store = useVariablesStore();
  const status = ref<ConnectionStatus>("connecting");
  const onlineStationIds = ref<number[]>([]);
  const socket = shallowRef<AppSocket | null>(null);

  onMounted(() => {
    const connection = createSocket(auth);

    // Fires on the first connection and after every reconnect.
    connection.on("connect", () => {
      status.value = "connected";
      // Events missed while offline are recovered by reloading the current state.
      void store.loadSnapshot();
      options.onConnect?.();
    });

    connection.on("disconnect", () => {
      status.value = "reconnecting";
    });

    connection.on("connect_error", () => {
      // `active` is false when the server rejected the handshake - no automatic retry then.
      status.value = connection.active ? "reconnecting" : "rejected";
    });

    connection.on("variable:changed", (event) => {
      store.applyChange(event);
      options.onVariableChanged?.(event);
    });

    connection.on("stations:presence", (stationIds) => {
      onlineStationIds.value = stationIds;
      options.onPresenceChanged?.(stationIds);
    });

    socket.value = connection;
  });

  onBeforeUnmount(() => {
    socket.value?.disconnect();
  });

  async function updateVariable(
    key: string,
    value: number,
  ): Promise<AckResponse<VariableChangedEvent | null>> {
    const connection = socket.value;

    if (!connection?.connected) {
      return {
        ok: false,
        error: { code: "OFFLINE", message: "Socket is not connected" },
      };
    }

    try {
      return await connection
        .timeout(ACK_TIMEOUT_MS)
        .emitWithAck("variable:update", { key, value });
    } catch {
      return {
        ok: false,
        error: { code: "TIMEOUT", message: "No acknowledgement from server" },
      };
    }
  }

  return { status, onlineStationIds, updateVariable };
}
