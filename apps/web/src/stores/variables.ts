import { computed, ref } from "vue";
import { defineStore } from "pinia";
import type {
  VariableChangedEvent,
  VariableDto,
} from "@station-monitor/shared";
import { fetchVariables } from "@/lib/api";

export const useVariablesStore = defineStore("variables", () => {
  const byKey = ref<Record<string, VariableDto>>({});
  const order = ref<string[]>([]);
  const isLoaded = ref(false);
  const loadError = ref<string | null>(null);

  const variables = computed(() =>
    order.value
      .map((key) => byKey.value[key])
      .filter((variable): variable is VariableDto => variable !== undefined),
  );

  /** Keeps the newest version - a late snapshot must not overwrite a fresher live event. */
  function upsert(variable: VariableDto) {
    const current = byKey.value[variable.key];

    if (
      current &&
      Date.parse(current.updatedAt) > Date.parse(variable.updatedAt)
    ) {
      return;
    }

    byKey.value[variable.key] = variable;
  }

  async function loadSnapshot() {
    try {
      const snapshot = await fetchVariables();
      order.value = snapshot.map((variable) => variable.key);
      snapshot.forEach(upsert);
      isLoaded.value = true;
      loadError.value = null;
    } catch (error) {
      console.error(error);
      loadError.value = "Nie udało się pobrać aktualnych wartości.";
    }
  }

  function applyChange(event: VariableChangedEvent) {
    upsert(event.variable);
  }

  return { variables, isLoaded, loadError, loadSnapshot, applyChange };
});
