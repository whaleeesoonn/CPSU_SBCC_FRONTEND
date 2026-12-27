<script setup>
import { computed } from 'vue'
import { ShieldCheck } from '@lucide/vue'

import { useAuthStore } from '@/stores/auth'
import { NAVIGATION_BY_ROLE } from './navigation'

const auth = useAuthStore()
const groups = computed(() => NAVIGATION_BY_ROLE[auth.user?.role] ?? [])
</script>

<template>
  <nav class="side" aria-label="Main navigation">
    <div class="brand">
      <span class="logo"><ShieldCheck :size="22" aria-hidden="true" /></span>
      <div>
        <b>CCS Checker</b>
        <small>CPSU College of Computer Studies</small>
      </div>
    </div>

    <template v-for="group in groups" :key="group.group">
      <p class="group">{{ group.group }}</p>
      <RouterLink
        v-for="item in group.items"
        :key="item.to"
        :to="{ name: item.to }"
        class="nav"
        active-class="on"
      >
        <component :is="item.icon" :size="20" aria-hidden="true" />
        {{ item.label }}
      </RouterLink>
    </template>
  </nav>
</template>

<style scoped>
.side {
  background: var(--w);
  border-right: 1px solid var(--line);
  padding: var(--s5) var(--s4);
  position: sticky;
  top: 0;
  height: 100vh;
  overflow: auto;
}

.brand {
  display: flex;
  gap: var(--s3);
  align-items: center;
  padding: 0 var(--s2) var(--s5);
}

.brand b {
  display: block;
}

.brand small {
  display: block;
  color: var(--mut);
  font-size: 13px;
  line-height: 16px;
}

.logo {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-btn);
  background: var(--mint);
  border: 1px solid var(--line);
  display: grid;
  place-items: center;
  color: var(--g7);
}

.group {
  font-size: 13px;
  color: var(--mut);
  font-weight: 500;
  padding: var(--s2) var(--s2) var(--s1);
  margin-top: var(--s3);
}

.nav {
  display: flex;
  align-items: center;
  gap: var(--s3);
  height: 48px;
  padding: 0 var(--s3);
  border-radius: var(--radius-btn);
  color: var(--ink);
  text-decoration: none;
  font-weight: 500;
}

.nav:hover {
  background: var(--bg);
}

.nav.on {
  background: var(--mint);
  color: var(--g7);
  box-shadow: inset 3px 0 0 var(--g7);
}

@media (max-width: 960px) {
  .side {
    position: static;
    height: auto;
    border-right: none;
    border-bottom: 1px solid var(--line);
  }
}
</style>
