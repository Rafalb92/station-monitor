<script setup lang="ts">
import { SIMULATION_DESCRIPTION, useMachineSimulation } from '@/composables/useMachineSimulation';

defineProps<{ disabled: boolean }>();

const { isRunning, remainingLabel, start, stop } = useMachineSimulation();
</script>

<template>
  <UTooltip :text="`Tryb demo: ${SIMULATION_DESCRIPTION}`">
    <UButton
      v-if="!isRunning"
      icon="i-lucide-play"
      color="neutral"
      variant="outline"
      :disabled="disabled"
      @click="start"
    >
      Symulacja maszyn
    </UButton>

    <UButton v-else icon="i-lucide-square" color="warning" variant="soft" @click="stop">
      Zatrzymaj · {{ remainingLabel }}
    </UButton>
  </UTooltip>
</template>