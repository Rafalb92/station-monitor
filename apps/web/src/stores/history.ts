import { ref } from "vue";
import { defineStore } from "pinia";
import {
  HISTORY_LIMIT_MAX,
  type VariableChangeDto,
} from "@station-monitor/shared";
import { fetchHistory } from "@/lib/api";

const MAX_ITEMS = 500;

export const useHistoryStore = defineStore("history", () => {
  const items = ref<VariableChangeDto[]>([]);
  const isLoaded = ref(false);
  const loadError = ref<string | null>(null);

  /** Merges by id, so a reload and live events never produce duplicates. */
  function merge(incoming: VariableChangeDto[]) {
    const byId = new Map<number, VariableChangeDto>();

    for (const item of [...items.value, ...incoming]) {
      byId.set(item.id, item);
    }

    items.value = [...byId.values()]
      .sort((a, b) => b.id - a.id)
      .slice(0, MAX_ITEMS);
  }

  async function loadRecent() {
    try {
      const page = await fetchHistory({ limit: HISTORY_LIMIT_MAX });
      merge(page.items);
      isLoaded.value = true;
      loadError.value = null;
    } catch (error) {
      console.error(error);
      loadError.value = "Nie udało się pobrać historii zmian.";
    }
  }

  function prepend(change: VariableChangeDto) {
    merge([change]);
  }

  return { items, isLoaded, loadError, loadRecent, prepend };
});
