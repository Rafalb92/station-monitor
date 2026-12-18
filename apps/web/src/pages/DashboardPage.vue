<script setup lang="ts">
import { computed } from 'vue';
import type { VariableChangeDto } from '@station-monitor/shared';
import ConnectionBadge from '@/components/ConnectionBadge.vue';
import DashboardVariableCard from '@/components/DashboardVariableCard.vue';
import DemoSimulationButton from '@/components/DemoSimulationButton.vue';
import HistoryTable from '@/components/HistoryTable.vue';
import StationsOverview from '@/components/StationsOverview.vue';
import VariableTrendChart from '@/components/VariableTrendChart.vue';
import { useRealtimeConnection } from '@/composables/useRealtimeConnection';
import { isDemoMode } from '@/lib/config';
import { useHistoryStore } from '@/stores/history';
import { useStationsStore } from '@/stores/stations';
import { useVariablesStore } from '@/stores/variables';

const variablesStore = useVariablesStore();
const historyStore = useHistoryStore();
const stationsStore = useStationsStore();

const { status, onlineStationIds } = useRealtimeConnection(
  { role: 'dashboard' },
  {
    onConnect: () => {
      void historyStore.loadRecent();
      void stationsStore.load();
    },
    onVariableChanged: (event) => historyStore.prepend(event.change),
    onPresenceChanged: () => {
      void stationsStore.load();
    },
  },
);

const changesByVariable = computed(() => {
  const groups = new Map<string, VariableChangeDto[]>();

  for (const change of historyStore.items) {
    const group = groups.get(change.variableKey) ?? [];
    group.push(change);
    groups.set(change.variableKey, group);
  }

  return groups;
});

const loadError = computed(() => variablesStore.loadError ?? historyStore.loadError);

const canSimulate = computed(() => status.value === 'connected' && variablesStore.isLoaded);
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 p-4 sm:p-6">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-sm font-semibold uppercase tracking-widest text-primary">Station Monitor</p>
        <h1 class="text-3xl font-bold text-highlighted">Dashboard</h1>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <DemoSimulationButton v-if="isDemoMode" :disabled="!canSimulate" />
        <ConnectionBadge :status="status" />
        <UColorModeButton />
      </div>
    </header>

    <UAlert
      v-if="loadError"
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="loadError"
    />

    <section class="grid gap-4 md:grid-cols-3">
      <template v-if="variablesStore.isLoaded">
        <DashboardVariableCard
          v-for="variable in variablesStore.variables"
          :key="variable.key"
          :variable="variable"
        />
      </template>

      <template v-else>
        <USkeleton v-for="n in 3" :key="n" class="h-48 rounded-xl" />
      </template>
    </section>

    <section class="grid gap-4 lg:grid-cols-3">
      <UCard class="lg:col-span-2">
        <template #header>
          <h2 class="font-semibold text-highlighted">Trendy</h2>
        </template>

        <div v-if="variablesStore.isLoaded" class="flex flex-col gap-6">
          <VariableTrendChart
            v-for="variable in variablesStore.variables"
            :key="variable.key"
            :variable="variable"
            :changes="changesByVariable.get(variable.key) ?? []"
          />
        </div>
        <USkeleton v-else class="h-96" />
      </UCard>

      <StationsOverview :stations="stationsStore.stations" :online-ids="onlineStationIds" />
    </section>

    <UCard>
      <template #header>
        <h2 class="font-semibold text-highlighted">Historia zmian</h2>
      </template>

      <HistoryTable
        v-if="historyStore.isLoaded"
        :items="historyStore.items"
        :variables="variablesStore.variables"
      />
      <USkeleton v-else class="h-64" />
    </UCard>
  </main>
</template>