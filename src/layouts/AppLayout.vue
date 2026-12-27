<script setup>
import SideNav from '@/components/layout/SideNav.vue'
import TopBar from '@/components/layout/TopBar.vue'
</script>

<template>
  <div class="app">
    <SideNav />
    <div class="main">
      <TopBar />
      <main class="page">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app {
  display: grid;
  grid-template-columns: var(--sidebar-width) 1fr;
  min-height: 100vh;
}

.main {
  min-width: 0;
}

.page {
  padding: var(--s6);
  display: grid;
  gap: var(--s5);
  max-width: var(--page-max-width);
}

@media (max-width: 960px) {
  .app {
    grid-template-columns: 1fr;
  }

  .page {
    padding: var(--s5);
  }
}
</style>
