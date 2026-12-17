<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { VariableDto } from '@station-monitor/shared';
import { formatTime, formatValue } from '@/lib/format';

const props = defineProps<{ variable: VariableDto }>();

const isHighlighted = ref(false);
let highlightTimer: ReturnType<typeof setTimeout> | undefined;

/** Position of the current value within the allowed range, 0-100%. */
const rangePosition = computed(() => {
  const { min, max, value } = props.variable;

  if (max === min) {
    return 0;
  }

  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
});

const lastChangeText = computed(() =>
  props.variable.updatedByStationId === null
    ? 'Wartość początkowa'
    : `Stacja ${props.variable.updatedByStationId}, ${formatTime(props.variable.updatedAt)}`,
);

// Flash the card on every change.
watch(
  () => props.variable.updatedAt,
  () => {
    isHighlighted.value = true;
    clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => {
      isHighlighted.value = false;
    }, 1500);
  },
);

onBeforeUnmount(() => clearTimeout(highlightTimer));
</script>

<template>
  <UCard
    class="transition-shadow duration-500"
    :class="isHighlighted ? 'shadow-lg shadow-primary/20 ring-2 ring-primary' : ''"
  >
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-semibold text-highlighted">{{ variable.label }}</h2>
        <span class="text-sm text-muted">{{ variable.unit }}</span>
      </div>

      <p class="text-5xl font-bold tabular-nums text-highlighted">
        {{ formatValue(variable.value, variable.step) }}
      </p>

      <div class="space-y-1">
        <div class="h-2 overflow-hidden rounded-full bg-elevated">
          <div
            class="h-full rounded-full bg-primary transition-all duration-500"
            :style="{ width: `${rangePosition}%` }"
          />
        </div>
        <div class="flex justify-between text-xs tabular-nums text-dimmed">
          <span>{{ formatValue(variable.min, variable.step) }}</span>
          <span>{{ formatValue(variable.max, variable.step) }}</span>
        </div>
      </div>

      <p class="text-sm text-muted">{{ lastChangeText }}</p>
    </div>
  </UCard>
</template>