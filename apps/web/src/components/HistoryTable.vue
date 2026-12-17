<script setup lang="ts">
import { computed, h, ref } from 'vue';
import type { TableColumn } from '@nuxt/ui';
import type { VariableChangeDto, VariableDto } from '@station-monitor/shared';
import { formatDateTime, formatValue } from '@/lib/format';

const props = defineProps<{
  items: VariableChangeDto[];
  variables: VariableDto[];
}>();

const ALL = 'all';
const variableFilter = ref(ALL);
const stationFilter = ref(ALL);

const variablesByKey = computed(() => new Map(props.variables.map((variable) => [variable.key, variable])));

const variableOptions = computed(() => [
  { label: 'Wszystkie zmienne', value: ALL },
  ...props.variables.map((variable) => ({ label: variable.label, value: variable.key })),
]);

const stationOptions = computed(() => {
  const ids = [...new Set(props.items.map((item) => item.stationId))].sort((a, b) => a - b);

  return [
    { label: 'Wszystkie stacje', value: ALL },
    ...ids.map((id) => ({ label: `Stacja ${id}`, value: String(id) })),
  ];
});

const filteredItems = computed(() =>
  props.items.filter(
    (item) =>
      (variableFilter.value === ALL || item.variableKey === variableFilter.value) &&
      (stationFilter.value === ALL || String(item.stationId) === stationFilter.value),
  ),
);

const columns: TableColumn<VariableChangeDto>[] = [
  {
    accessorKey: 'createdAt',
    header: 'Czas',
    cell: ({ row }) => formatDateTime(row.original.createdAt),
  },
  {
    accessorKey: 'stationId',
    header: 'Stacja',
    cell: ({ row }) => `Stacja ${row.original.stationId}`,
  },
  {
    accessorKey: 'variableKey',
    header: 'Zmienna',
    cell: ({ row }) =>
      variablesByKey.value.get(row.original.variableKey)?.label ?? row.original.variableKey,
  },
  {
    id: 'change',
    header: 'Zmiana',
    cell: ({ row }) => {
      const { oldValue, newValue, variableKey } = row.original;
      const variable = variablesByKey.value.get(variableKey);
      const step = variable?.step ?? 1;

      return h(
        'span',
        { class: 'tabular-nums' },
        `${formatValue(oldValue, step)} → ${formatValue(newValue, step)} ${variable?.unit ?? ''}`,
      );
    },
  },
  {
    id: 'delta',
    header: 'Różnica',
    cell: ({ row }) => {
      const { oldValue, newValue, variableKey } = row.original;
      const step = variablesByKey.value.get(variableKey)?.step ?? 1;
      const delta = newValue - oldValue;

      return h(
        'span',
        { class: ['tabular-nums font-medium', delta > 0 ? 'text-success' : 'text-error'] },
        `${delta > 0 ? '+' : ''}${formatValue(delta, step)}`,
      );
    },
  },
];
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center gap-3">
      <USelect v-model="variableFilter" :items="variableOptions" class="w-52" />
      <USelect v-model="stationFilter" :items="stationOptions" class="w-52" />
      <span class="ml-auto text-sm text-muted">{{ filteredItems.length }} wpisów</span>
    </div>

    <UTable :data="filteredItems" :columns="columns" sticky class="max-h-112" />
  </div>
</template>