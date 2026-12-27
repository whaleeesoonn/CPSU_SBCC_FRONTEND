<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { BookOpen, LayoutDashboard } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import { getStudentTitle } from '@/services/titleService'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessage } from '@/utils/errors'

const router = useRouter()
const auth = useAuthStore()

const state = ref(null)
const loading = ref(true)
const loadError = ref('')

async function loadStatus() {
  loading.value = true
  loadError.value = ''
  try {
    state.value = await getStudentTitle()
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

onMounted(loadStatus)
</script>

<template>
  <div class="dashboard">
    <div class="ph">
      <p>
        Signed in as <b>{{ auth.user?.full_name }}</b> (<span class="mono">{{
          auth.user?.username
        }}</span
        >).
      </p>
      <Button @click="router.push({ name: 'student-register-title' })">
        <BookOpen :size="18" aria-hidden="true" />
        {{ state?.title ? 'View Title Registration' : 'Register Title' }}
      </Button>
    </div>

    <Card title="Capstone title status" :icon="LayoutDashboard">
      <p v-if="loading" class="mut" role="status">Loading title status...</p>
      <div v-else-if="loadError" class="error-box">
        <p class="form-error" role="alert">{{ loadError }}</p>
        <Button variant="outline" @click="loadStatus">Retry</Button>
      </div>
      <dl v-else-if="state" class="kv">
        <dt>Assigned adviser</dt>
        <dd>{{ state.adviserName || 'Not assigned yet' }}</dd>
        <dt>Title</dt>
        <dd>{{ state.title?.title || 'Not submitted yet' }}</dd>
        <dt>Status</dt>
        <dd>
          <Chip v-if="state.title" :variant="state.title.statusMeta.variant">
            {{ state.title.statusMeta.label }}
          </Chip>
          <span v-else class="mut">Not submitted</span>
        </dd>
        <template v-if="state.title?.facultyRemarks">
          <dt>Adviser remarks</dt>
          <dd>{{ state.title.facultyRemarks }}</dd>
        </template>
      </dl>
      <p v-if="state && state.title?.status !== 'approved'" class="mut note">
        Scans stay locked until your adviser approves your capstone title.
      </p>
    </Card>
  </div>
</template>

<style scoped>
.dashboard {
  display: grid;
  gap: var(--s5);
}

.ph {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s4);
  flex-wrap: wrap;
}

.error-box {
  display: flex;
  align-items: center;
  gap: var(--s4);
}

.kv {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: var(--s2) var(--s4);
}

.kv dt {
  color: var(--mut);
}

.kv dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.note {
  margin-top: var(--s4);
}
</style>
