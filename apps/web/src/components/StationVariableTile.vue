<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { decimalsOf, type VariableDto } from '@station-monitor/shared';
import { formatTime, formatValue } from '@/lib/format';

const props = defineProps<{
  variable: VariableDto;
  stationId: number;
  disabled: boolean;
  save: (value: number) => Promise<boolean>;
}>();

const draft = ref(props.variable.value);
const isDirty = ref(false);
const isSaving = ref(false);
const isHighlighted = ref(false);
let highlightTimer: ReturnType<typeof setTimeout> | undefined;

const formatOptions = computed(() => {
  const digits = decimalsOf(props.variable.step);
  return { minimumFractionDigits: digits, maximumFractionDigits: digits };
});

const hasPendingChange = computed(() => isDirty.value && draft.value !== props.variable.value);

const canSubmit = computed(() => hasPendingChange.value && !props.disabled && !isSaving.value);

const lastChangeText = computed(() =>
  props.variable.updatedByStationId === null
    ? 'Wartość początkowa'
    : `Ostatnia zmiana: stacja ${props.variable.updatedByStationId}, ${formatTime(props.variable.updatedAt)}`,
);

// Follow live updates unless the operator is in the middle of editing.
watch(
  () => props.variable.value,
  (value) => {
    if (!isDirty.value) {
      draft.value = value;
    }
  },
);

// Flash the tile when another station changed the value.
watch(
  () => props.variable.updatedAt,
  () => {
    if (props.variable.updatedByStationId === props.stationId) {
      return;
    }

    isHighlighted.value = true;
    clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => {
      isHighlighted.value = false;
    }, 1500);
  },
);

onBeforeUnmount(() => clearTimeout(highlightTimer));

function onDraftChange(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return;
  }

  draft.value = value;
  isDirty.value = true;
}

function reset() {
  isDirty.value = false;
  draft.value = props.variable.value;
}

async function submit() {
  if (!canSubmit.value) {
    return;
  }

  isSaving.value = true;
  const saved = await props.save(draft.value);
  isSaving.value = false;

  if (saved) {
    reset();
  }
}
</script>

<template>
  <UCard
    class="transition-shadow duration-500"
    :class="isHighlighted ? 'shadow-lg shadow-primary/20 ring-2 ring-primary' : ''"
  >
    <div class="flex flex-col gap-5">
      <div class="flex items-start justify-between gap-2">
        <h2 class="text-lg font-semibold text-highlighted">{{ variable.label }}</h2>
        <UBadge variant="subtle" color="neutral">
          {{ formatValue(variable.min, variable.step) }}–{{ formatValue(variable.max, variable.step) }}
          {{ variable.unit }}
        </UBadge>
      </div>

      <p class="flex items-baseline gap-2">
        <span class="text-6xl font-bold tabular-nums text-highlighted">
          {{ formatValue(variable.value, variable.step) }}
        </span>
        <span class="text-2xl text-muted">{{ variable.unit }}</span>
      </p>

      <p class="text-sm text-muted">{{ lastChangeText }}</p>

      <USeparator />

      <form class="flex flex-col gap-3" @submit.prevent="submit">
        <UInputNumber
          :model-value="draft"
          :min="variable.min"
          :max="variable.max"
          :step="variable.step"
          :format-options="formatOptions"
          :disabled="disabled"
          size="xl"
          class="w-full"
          @update:model-value="onDraftChange"
        />

        <div class="grid grid-cols-2 gap-2">
          <UButton
            type="button"
            color="neutral"
            variant="soft"
            size="lg"
            block
            :disabled="!isDirty || isSaving"
            @click="reset"
          >
            Cofnij
          </UButton>

          <UButton
            type="submit"
            size="lg"
            block
            icon="i-lucide-check"
            :loading="isSaving"
            :disabled="!canSubmit"
          >
            Zatwierdź
          </UButton>
        </div>

        <p v-if="hasPendingChange" class="text-sm text-warning">
          Niezatwierdzona zmiana: {{ formatValue(draft, variable.step) }} {{ variable.unit }}
        </p>
      </form>
    </div>
  </UCard>
</template>