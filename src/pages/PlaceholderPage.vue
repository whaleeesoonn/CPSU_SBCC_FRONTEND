<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <section class="placeholder">
    <h1>{{ route.meta.title }}</h1>
    <p class="mut">This page will be built in a later step.</p>
  </section>
</template>

<style scoped>
.placeholder {
  display: grid;
  gap: var(--s2);
}
</style>
