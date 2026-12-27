<script setup>
// A titled group of related content, with an optional icon (cpsu-ccs-ui rule 4).
defineProps({
  title: { type: String, required: true },
  icon: { type: [Object, Function], default: null },
})
</script>

<template>
  <section class="card">
    <h3>
      <component :is="icon" v-if="icon" :size="20" aria-hidden="true" />
      {{ title }}
    </h3>
    <slot />
  </section>
</template>

<style scoped>
.card {
  background: var(--w);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: var(--s5);
}

h3 {
  display: flex;
  align-items: center;
  gap: var(--s2);
  margin-bottom: var(--s4);
}

h3 svg {
  color: var(--g7);
}
</style>
