<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Activity, FileBarChart2, UserPlus, Users } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import { getDashboardActivity, getDashboardSummary } from '@/services/dashboardService'
import { getErrorMessage } from '@/utils/errors'

const router = useRouter()

const summary = ref(null)
const summaryLoading = ref(true)
const summaryError = ref('')

const activity = ref([])
const activityLoading = ref(true)
const activityError = ref('')

async function loadSummary() {
  summaryLoading.value = true
  summaryError.value = ''
  try {
    summary.value = await getDashboardSummary()
  } catch (error) {
    summaryError.value = getErrorMessage(error)
  } finally {
    summaryLoading.value = false
  }
}

async function loadActivity() {
  activityLoading.value = true
  activityError.value = ''
  try {
    activity.value = await getDashboardActivity()
  } catch (error) {
    activityError.value = getErrorMessage(error)
  } finally {
    activityLoading.value = false
  }
}

onMounted(() => {
  loadSummary()
  loadActivity()
})
</script>

<template>
  <div class="dashboard">
    <div class="ph">
      <p>Overview of student groups, faculty accounts, and recent account activity.</p>
      <div class="actions">
        <Button variant="outline" @click="router.push({ name: 'admin-faculty' })">
          <UserPlus :size="18" aria-hidden="true" />
          Create Faculty
        </Button>
        <Button @click="router.push({ name: 'admin-student-groups' })">
          <Users :size="18" aria-hidden="true" />
          Create Student Group
        </Button>
      </div>
    </div>

    <p v-if="summaryLoading" class="mut" role="status">Loading summary...</p>
    <div v-else-if="summaryError" class="error-box">
      <p class="form-error" role="alert">{{ summaryError }}</p>
      <Button variant="outline" @click="loadSummary">Retry</Button>
    </div>
    <section v-else-if="summary" class="stats" aria-label="Account summary">
      <div class="stat">
        <span class="mut">Total student groups</span>
        <b>{{ summary.totalGroups }}</b>
      </div>
      <div class="stat">
        <span class="mut">Total faculty</span>
        <b>{{ summary.totalFaculty }}</b>
      </div>
      <div class="stat">
        <span class="mut">Active accounts</span>
        <b>{{ summary.activeAccounts }}</b>
      </div>
      <div class="stat">
        <span class="mut">Deactivated accounts</span>
        <b>{{ summary.deactivatedAccounts }}</b>
      </div>
      <div class="stat">
        <span class="mut">Groups without adviser</span>
        <b>{{ summary.groupsWithoutAdviser }}</b>
      </div>
      <div class="stat">
        <span class="mut">Pending titles</span>
        <b>{{ summary.pendingTitles }}</b>
      </div>
    </section>

    <Card title="Scan and report statistics" :icon="FileBarChart2">
      <p class="mut">Not available until reports exist.</p>
    </Card>

    <Card title="Account activity" :icon="Activity">
      <p v-if="activityLoading" class="mut" role="status">Loading activity...</p>
      <div v-else-if="activityError" class="error-box">
        <p class="form-error" role="alert">{{ activityError }}</p>
        <Button variant="outline" @click="loadActivity">Retry</Button>
      </div>
      <p v-else-if="activity.length === 0" class="mut">No account activity yet.</p>
      <div v-else class="tw">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Action</th>
              <th>Actor</th>
              <th>Target</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in activity" :key="item.id">
              <td>{{ item.time }}</td>
              <td>{{ item.action }}</td>
              <td>{{ item.actor }}</td>
              <td class="mono">{{ item.target }}</td>
            </tr>
          </tbody>
        </table>
      </div>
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

.ph p {
  color: var(--mut);
  max-width: 640px;
}

.actions {
  display: flex;
  gap: var(--s3);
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
  flex-wrap: wrap;
}

.error-box .form-error {
  margin-bottom: 0;
}

.tw {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

th {
  text-align: left;
  font-weight: 500;
  color: var(--mut);
  padding: var(--s3) var(--s4);
  background: var(--bg);
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}

td {
  padding: var(--s3) var(--s4);
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
}
</style>
