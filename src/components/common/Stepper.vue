<script setup>
import { computed } from 'vue'

const props = defineProps({
  steps: { type: Array, required: true },
  current: { type: Number, required: true },
  detail: { type: String, default: '' },
})

const progressPercent = computed(() => {
  if (!props.steps.length) return 0
  return Math.round((props.current / props.steps.length) * 100)
})
</script>

<template>
  <div class="stp">
    <ol>
      <li
        v-for="(step, index) in steps"
        :key="step"
        :class="{ cur: index + 1 === current, done: index + 1 < current }"
      >
        <span class="dot">{{ index + 1 }}</span>
        <span>{{ step }}</span>
      </li>
    </ol>
    <div class="stm">
      <span>Step {{ current }} of {{ steps.length }}</span>
      <span v-if="detail">{{ detail }}</span>
    </div>
    <div class="pb"><i :style="{ width: `${progressPercent}%` }"></i></div>
  </div>
</template>

<style scoped>
.stp ol {
  list-style: none;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--s2);
  margin-bottom: var(--s4);
}

.stp li {
  display: flex;
  align-items: center;
  gap: var(--s2);
  color: var(--mut);
  font-weight: 500;
}

.dot {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid var(--line);
  display: grid;
  place-items: center;
  font-size: 13px;
  background: var(--w);
  flex: none;
}

li.cur {
  color: var(--ink);
}

li.cur .dot {
  border: 2px solid var(--g7);
  color: var(--g7);
}

li.done {
  color: var(--g7);
}

li.done .dot {
  background: var(--mint);
  border-color: var(--line);
}

.stm {
  display: flex;
  justify-content: space-between;
  color: var(--mut);
  font-size: 13px;
  margin-bottom: var(--s2);
}

.pb {
  height: 8px;
  background: var(--mint);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.pb i {
  display: block;
  height: 100%;
  background: var(--g7);
}

@media (max-width: 720px) {
  .stp ol {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
