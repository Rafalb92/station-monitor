<script setup lang="ts">
import { computed } from 'vue';
import { STATION_ID_MAX, STATION_ID_MIN, stationIdSchema } from '@station-monitor/shared';
import StationPanel from '@/components/StationPanel.vue';

const props = defineProps<{ stationId: string }>();

// The same schema validates the station number on the server and in the browser.
const parsedStationId = computed(() => stationIdSchema.safeParse(props.stationId));
</script>

<template>
  <StationPanel
    v-if="parsedStationId.success"
    :key="parsedStationId.data"
    :station-id="parsedStationId.data"
  />

  <main v-else class="mx-auto max-w-5xl p-6">
    <UAlert
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Nieprawidłowy numer stacji"
      :description="`Numer stacji musi być liczbą całkowitą od ${STATION_ID_MIN} do ${STATION_ID_MAX}, np. /stacja/3.`"
    />
  </main>
</template>