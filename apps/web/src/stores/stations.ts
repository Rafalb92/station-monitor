import { ref } from "vue";
import { defineStore } from "pinia";
import type { StationDto } from "@station-monitor/shared";
import { fetchStations } from "@/lib/api";

export const useStationsStore = defineStore("stations", () => {
  const stations = ref<StationDto[]>([]);

  async function load() {
    try {
      stations.value = await fetchStations();
    } catch (error) {
      console.error(error);
    }
  }

  return { stations, load };
});
