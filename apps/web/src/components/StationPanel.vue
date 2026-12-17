<script setup lang="ts">
import { computed } from 'vue';
import type { VariableChangedEvent } from '@station-monitor/shared';
import ConnectionBadge from '@/components/ConnectionBadge.vue';
import StationVariableTile from '@/components/StationVariableTile.vue';
import { useRealtimeConnection } from '@/composables/useRealtimeConnection';
import { describeError } from '@/lib/errors';
import { formatValue } from '@/lib/format';
import { useVariablesStore } from '@/stores/variables';

const props = defineProps<{ stationId: number }>();

const store = useVariablesStore();
const toast = useToast();

function notifyExternalChange({ variable, change }: VariableChangedEvent) {
  if (change.stationId === props.stationId) {
    return;
  }

  toast.add({
    title: `${variable.label}: ${formatValue(change.oldValue, variable.step)} → ${formatValue(change.newValue, variable.step)} ${variable.unit}`,
    description: `Zmieniono na stacji ${change.stationId}`,
    icon: 'i-lucide-refresh-cw',
    color: 'info',
  });
}

const { status, updateVariable } = useRealtimeConnection(
  { role: 'station', stationId: props.stationId },
  { onVariableChanged: notifyExternalChange },
);

const isOnline = computed(() => status.value === 'connected');

async function save(key: string, value: number): Promise<boolean> {
  const response = await updateVariable(key, value);

  if (!response.ok) {
    toast.add({
      title: 'Nie zapisano zmiany',
      description: describeError(response.error),
      icon: 'i-lucide-circle-alert',
      color: 'error',
    });
    return false;
  }

  if (response.data) {
    const { variable } = response.data;
    toast.add({
      title: 'Zapisano',
      description: `${variable.label}: ${formatValue(variable.value, variable.step)} ${variable.unit}`,
      icon: 'i-lucide-check',
      color: 'success',
    });
  }

  return true;
}
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 p-4 sm:p-6">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-sm font-semibold uppercase tracking-widest text-primary">Stanowisko</p>
        <h1 class="text-4xl font-bold text-highlighted">Stacja {{ stationId }}</h1>
      </div>
      <ConnectionBadge :status="status" />
    </header>

    <UAlert
      v-if="status === 'rejected'"
      color="error"
      variant="subtle"
      icon="i-lucide-shield-alert"
      title="Serwer odrzucił połączenie"
      description="Sprawdź numer stacji w adresie strony."
    />

    <UAlert
      v-else-if="store.loadError"
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="store.loadError"
    />

    <div class="grid gap-4 md:grid-cols-3">
      <template v-if="store.isLoaded">
        <StationVariableTile
          v-for="variable in store.variables"
          :key="variable.key"
          :variable="variable"
          :station-id="stationId"
          :disabled="!isOnline"
          :save="(value) => save(variable.key, value)"
        />
      </template>

      <template v-else>
        <USkeleton v-for="n in 3" :key="n" class="h-80 rounded-xl" />
      </template>
    </div>
  </main>
</template>