<script setup>
import { LoaderCircle } from '@lucide/vue'

// variant: primary (solid green, one per page), outline, or light.
defineProps({
  variant: { type: String, default: 'primary' },
  type: { type: String, default: 'button' },
  loading: { type: Boolean, default: false },
  loadingLabel: { type: String, default: 'Please wait...' },
  disabled: { type: Boolean, default: false },
})
</script>

<template>
  <button
    :type="type"
    class="btn"
    :class="[variant, { 'is-loading': loading }]"
    :disabled="disabled || loading"
  >
    <template v-if="loading">
      <LoaderCircle class="sp" :size="20" aria-hidden="true" />
      {{ loadingLabel }}
    </template>
    <slot v-else />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--s2);
  min-height: 48px;
  padding: 0 var(--s5);
  border-radius: var(--radius-btn);
  border: 1px solid transparent;
  font: 500 15px/24px var(--sans);
  cursor: pointer;
  white-space: nowrap;
}

.primary {
  background: var(--g7);
  color: var(--w);
}

.primary:hover {
  background: var(--g9);
}

.outline {
  background: var(--w);
  color: var(--g7);
  border-color: var(--g7);
}

.outline:hover {
  background: var(--mint);
}

.light {
  background: var(--mint);
  color: var(--g7);
  border-color: var(--line);
}

.light:hover {
  border-color: var(--g7);
}

.btn:disabled,
.btn.is-loading {
  opacity: 0.7;
  cursor: progress;
}

.sp {
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .sp {
    animation-duration: 2.4s;
  }
}
</style>
