<script setup lang="ts">
import { isDemoMode } from '@/lib/config';

const demoStations = [1, 2, 3];
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 p-6">
    <header class="space-y-3">
      <p class="text-sm font-semibold uppercase tracking-widest text-primary">Station Monitor</p>
      <h1 class="text-4xl font-bold text-highlighted">
        Zbieranie danych ze stanowisk w czasie rzeczywistym
      </h1>
      <p class="text-lg text-muted">
        Każda stacja może zmienić trzy parametry procesu. Zmiana trafia natychmiast na wszystkie
        ekrany oraz na dashboard z historią i wykresami.
      </p>
    </header>

    <UCard>
      <template #header>
        <h2 class="font-semibold text-highlighted">Jak przetestować</h2>
      </template>

      <p class="mb-4 text-muted">
        Otwórz kilka stacji i dashboard w osobnych kartach lub oknach obok siebie, a potem zmień
        wartość na dowolnej stacji.
        <template v-if="isDemoMode">
          Na dashboardzie możesz też włączyć symulację maszyn, która przez kilka minut sama zgłasza
          zmiany.
        </template>
      </p>

      <div class="flex flex-wrap gap-3">
        <UButton
          v-for="id in demoStations"
          :key="id"
          :to="{ name: 'station', params: { stationId: id } }"
          target="_blank"
          size="lg"
          variant="soft"
          icon="i-lucide-monitor"
        >
          Stacja {{ id }}
        </UButton>

        <UButton
          :to="{ name: 'dashboard' }"
          target="_blank"
          size="lg"
          icon="i-lucide-layout-dashboard"
        >
          Dashboard
        </UButton>
      </div>
    </UCard>
  </main>
</template>