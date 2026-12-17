<script setup lang="ts">
import { computed } from 'vue';
import type { ConnectionStatus } from '@/composables/useRealtimeConnection';

const props = defineProps<{ status: ConnectionStatus }>();

const VIEW = {
  connecting: { label: 'Łączenie…', color: 'neutral' },
  connected: { label: 'Połączono', color: 'success' },
  reconnecting: { label: 'Brak połączenia, ponawiam…', color: 'warning' },
  rejected: { label: 'Połączenie odrzucone', color: 'error' },
} as const;

const view = computed(() => VIEW[props.status]);
</script>

<template>
  <UBadge :color="view.color" variant="subtle" size="lg" class="gap-2">
    <span
      class="size-2 rounded-full bg-current"
      :class="{ 'animate-pulse': status !== 'connected' }"
    />
    {{ view.label }}
  </UBadge>
</template>