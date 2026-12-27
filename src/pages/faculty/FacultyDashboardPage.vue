<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { BookCheck } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import { getFacultyDashboardSummary } from '@/services/dashboardService'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessage } from '@/utils/errors'

const router = useRouter()
const auth = useAuthStore()

const summary = ref(null)
const loading = ref(true)
const loadError = ref('')

async function loadSummary() {
  loading.value = true
  loadError.value = ''
  try {
    summary.value = await getFacultyDashboardSummary()
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

onMounted(loadSummary)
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
      <Button @click="router.push({ name: 'faculty-title-approvals' })">
        <BookCheck :size="18" aria-hidden="true" />
        Review Title Approvals
      </Button>
    </div>

    <p v-if="loading" class="mut" role="status">Loading summary...</p>
    <div v-else-if="loadError" class="error-box">
      <p class="form-error" role="alert">{{ loadError }}</p>
      <Button variant="outline" @click="loadSummary">Retry</Button>
    </div>
    <section v-else-if="summary" class="stats" aria-label="Advisee title summary">
      <div class="stat">
        <span class="mut">Advisee groups</span>
        <b>{{ summary.adviseeGroups }}</b>
      </div>
      <div class="stat">
        <span class="mut">Pending titles</span>
        <b>{{ summary.pendingTitles }}</b>
      </div>
      <div class="stat">
        <span class="mut">Approved titles</span>
        <b>{{ summary.approvedTitles }}</b>
      </div>
      <div class="stat">
        <span class="mut">Returned titles</span>
        <b>{{ summary.returnedTitles }}</b>
      </div>
    </section>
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

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--s4);
}

.stat {
  background: var(--w);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: var(--s5);
}

.stat b {
  display: block;
  font-size: 28px;
  line-height: 40px;
  font-weight: 600;
  margin-top: var(--s1);
}

.error-box {
  display: flex;
  align-items: center;
  gap: var(--s4);
}
</style>
