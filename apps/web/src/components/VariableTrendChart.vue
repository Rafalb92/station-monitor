<script setup lang="ts">
import '@/lib/echarts';
import { computed, onBeforeUnmount, ref } from 'vue';
import VChart from 'vue-echarts';
import type { EChartsOption } from 'echarts';
import type { VariableChangeDto, VariableDto } from '@station-monitor/shared';
import { formatValue } from '@/lib/format';

const props = defineProps<{
  variable: VariableDto;
  /** Changes of this variable, newest first. */
  changes: VariableChangeDto[];
}>();

const LINE_COLOR = '#f59e0b';
const AXIS_LABEL_COLOR = '#a1a1aa';
const GRID_LINE_COLOR = 'rgba(161, 161, 170, 0.2)';

// Extend the last value to "now" so the chart keeps moving between changes.
const now = ref(Date.now());
const ticker = setInterval(() => {
  now.value = Date.now();
}, 5000);

onBeforeUnmount(() => clearInterval(ticker));

const points = computed<[number, number][]>(() => {
  const ordered = [...props.changes].sort((a, b) => a.id - b.id);
  const series: [number, number][] = ordered.map((change) => [
    Date.parse(change.createdAt),
    change.newValue,
  ]);

  if (series.length === 0) {
    series.push([Date.parse(props.variable.updatedAt), props.variable.value]);
  }

  series.push([Math.max(now.value, Date.parse(props.variable.updatedAt)), props.variable.value]);
  return series;
});

const option = computed<EChartsOption>(() => ({
  animationDuration: 300,
  grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
  tooltip: {
    trigger: 'axis',
    valueFormatter: (value) => `${formatValue(Number(value), props.variable.step)} ${props.variable.unit}`,
  },
  dataZoom: [{ type: 'inside' }],
  xAxis: {
    type: 'time',
    axisLabel: { color: AXIS_LABEL_COLOR, hideOverlap: true },
    axisLine: { lineStyle: { color: GRID_LINE_COLOR } },
    splitLine: { show: false },
  },
  yAxis: {
    type: 'value',
    min: props.variable.min,
    max: props.variable.max,
    axisLabel: { color: AXIS_LABEL_COLOR },
    splitLine: { lineStyle: { color: GRID_LINE_COLOR } },
  },
  series: [
    {
      type: 'line',
      step: 'end',
      showSymbol: false,
      data: points.value,
      itemStyle: { color: LINE_COLOR },
      lineStyle: { color: LINE_COLOR, width: 2 },
      areaStyle: { color: LINE_COLOR, opacity: 0.12 },
    },
  ],
}));
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-baseline justify-between gap-2">
      <h3 class="font-medium text-highlighted">{{ variable.label }}</h3>
      <span class="text-sm tabular-nums text-muted">
        {{ formatValue(variable.value, variable.step) }} {{ variable.unit }}
      </span>
    </div>
    <VChart :option="option" autoresize class="h-52 w-full" />
  </div>
</template>