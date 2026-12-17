<script setup lang="ts">
import { computed } from 'vue';
import type { StationDto } from '@station-monitor/shared';
import { formatDateTime } from '@/lib/format';

const props = defineProps<{
  stations: StationDto[];
  onlineIds: number[];
}>();

const rows = computed(() => {
  const online = new Set(props.onlineIds);
  const known = new Map(props.stations.map((station) => [station.id, station]));
  const ids = new Set([...known.keys(), ...props.onlineIds]);

  return [...ids]
    .sort((a, b) => a - b)
    .map((id) => ({
      id,
      isOnline: online.has(id),
      lastSeenAt: known.get(id)?.lastSeenAt ?? null,
    }));
});
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-semibold text-highlighted">Stacje</h2>
        <UBadge color="success" variant="subtle">{{ onlineIds.length }} online</UBadge>
      </div>
    </template>

    <p v-if="rows.length === 0" class="text-sm text-muted">
      Żadna stacja jeszcze się nie połączyła.
    </p>

    <ul v-else class="divide-y divide-default">
      <li v-for="row in rows" :key="row.id" class="flex items-center gap-3 py-2">
        <span
          class="size-2.5 rounded-full"
          :class="row.isOnline ? 'bg-success animate-pulse' : 'bg-dimmed'"
        />
        <span class="font-medium text-highlighted">Stacja {{ row.id }}</span>
        <span class="ml-auto text-sm text-muted">
          <template v-if="row.isOnline">online</template>
          <template v-else-if="row.lastSeenAt">ostatnio {{ formatDateTime(row.lastSeenAt) }}</template>
        </span>
        <UButton
          :to="{ name: 'station', params: { stationId: row.id } }"
          target="_blank"
          icon="i-lucide-external-link"
          color="neutral"
          variant="ghost"
          size="xs"
          :aria-label="`Otwórz stację ${row.id}`"
        />
      </li>
    </ul>
  </UCard>
</template>