<script setup>
// Shared status chip (cpsu-ccs-ui). Always show the status word, never color alone.
// variant: pass | fail | review | na | running
defineProps({
  variant: { type: String, default: 'na' },
})
</script>

<template>
  <span class="chip" :class="variant">
    <slot />
  </span>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 var(--s2);
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
}

.pass {
  background: var(--chip-pass-bg);
  color: var(--chip-pass-text);
}

.fail {
  background: var(--chip-fail-bg);
  color: var(--chip-fail-text);
}

.review {
  background: var(--chip-review-bg);
  color: var(--chip-review-text);
}

.na {
  background: var(--chip-na-bg);
  color: var(--chip-na-text);
}

.running {
  background: var(--chip-running-bg);
  color: var(--chip-running-text);
}
</style>
