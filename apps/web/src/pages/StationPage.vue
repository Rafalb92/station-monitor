<script setup lang="ts">
import { computed } from 'vue';
import { STATION_ID_MAX, STATION_ID_MIN, stationIdSchema } from '@station-monitor/shared';

const props = defineProps<{ stationId: string }>();

// The same schema validates the station number on the server and in the browser.
const parsedStationId = computed(() => stationIdSchema.safeParse(props.stationId));
</script>

<template>
  <main class="mx-auto max-w-5xl p-6">
    <UAlert
      v-if="!parsedStationId.success"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Nieprawidłowy numer stacji"
      :description="`Numer stacji musi być liczbą całkowitą od ${STATION_ID_MIN} do ${STATION_ID_MAX}, np. /stacja/3.`"
    />

    <h1 v-else class="text-3xl font-bold text-highlighted">Stacja {{ parsedStationId.data }}</h1>
  </main>
</template>