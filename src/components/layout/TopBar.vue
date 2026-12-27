<script setup>
import { useRoute, useRouter } from 'vue-router'
import { Bell, ChevronDown, CircleUser, LogOut } from '@lucide/vue'

import IconButton from '@/components/common/IconButton.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const { submit: signOut } = useSubmit(async () => {
  await auth.logout()
  await router.push({ name: 'login' })
})
</script>

<template>
  <header class="top">
    <h1>{{ route.meta.title }}</h1>
    <!-- Placeholders: search, notifications and the profile menu are built in later phases. -->
    <IconButton label="Notifications"><Bell :size="20" aria-hidden="true" /></IconButton>
    <IconButton :label="`Profile menu for ${auth.user?.full_name ?? 'user'}`">
      <CircleUser :size="20" aria-hidden="true" />
      <ChevronDown :size="16" aria-hidden="true" />
    </IconButton>
    <IconButton label="Sign out" @click="signOut"
      ><LogOut :size="20" aria-hidden="true"
    /></IconButton>
  </header>
</template>

<style scoped>
.top {
  display: flex;
  align-items: center;
  gap: var(--s4);
  height: var(--topbar-height);
  padding: 0 var(--s6);
  background: var(--w);
  border-bottom: 1px solid var(--line);
  position: sticky;
  top: 0;
  z-index: 5;
}

.top h1 {
  flex: 1;
}
</style>
