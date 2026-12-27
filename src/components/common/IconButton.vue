<script setup>
// Icon-only button: 42x42 with a required accessible label (cpsu-ccs-ui rule 3).
defineProps({
  label: { type: String, required: true },
})
</script>

<template>
  <button type="button" class="icon-button" :aria-label="label" :title="label">
    <slot />
  </button>
</template>

<style scoped>
.icon-button {
  min-width: 42px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--s1);
  padding: 0 var(--s2);
  border: 1px solid var(--line);
  background: var(--w);
  color: var(--ink);
  border-radius: var(--radius-btn);
  cursor: pointer;
  font: inherit;
}

.icon-button:hover {
  background: var(--mint);
}
</style>
