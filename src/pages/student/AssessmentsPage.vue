<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ClipboardList, Play } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import ScanProgress from '@/components/common/ScanProgress.vue'
import { usePolling } from '@/composables/usePolling'
import { useSubmit } from '@/composables/useSubmit'
import { beginUrlAssessment, getAssessmentsList } from '@/services/assessmentService'
import { getErrorMessage } from '@/utils/errors'

const PAGE_SIZE = 20
const router = useRouter()

const items = ref([])
const total = ref(0)
const page = ref(1)
const hasActiveScan = ref(false)
const loading = ref(true)
const loadError = ref('')

const activeAssessment = computed(
  () => items.value.find((item) => item.status === 'queued' || item.status === 'running') || null,
)
const pastAssessments = computed(() =>
  items.value.filter((item) => item.status !== 'queued' && item.status !== 'running'),
)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

const { start: startPolling, stop: stopPolling } = usePolling(loadAssessments)

async function loadAssessments() {
  loadError.value = ''
  try {
    const res = await getAssessmentsList({ page: page.value, pageSize: PAGE_SIZE })
    items.value = res.items
    total.value = res.total
    hasActiveScan.value = res.hasActiveScan
    if (res.hasActiveScan) {
      startPolling()
    } else {
      stopPolling()
    }
  } catch (error) {
    stopPolling()
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

const {
  submitting: retrying,
  errorMessage: retryError,
  submit: runRetry,
} = useSubmit(async () => {
  const next = await beginUrlAssessment()
  await router.push({ name: 'student-assessment', params: { id: next.id } })
})

function goToPage(nextPage) {
  page.value = nextPage
  loading.value = true
  loadAssessments()
}

onMounted(loadAssessments)
</script>

<template>
  <div class="assessments-page">
    <div class="ph">
      <p>Track active scans and review past security assessments.</p>
      <Button :disabled="hasActiveScan" @click="router.push({ name: 'student-ready' })">
        <Play :size="18" aria-hidden="true" />
        Start Assessment
      </Button>
    </div>

    <p v-if="loading" class="mut" role="status">Loading assessments...</p>
    <div v-else-if="loadError" class="row-actions">
      <p class="form-error" role="alert">{{ loadError }}</p>
      <Button variant="outline" @click="loadAssessments">Retry</Button>
    </div>

    <template v-else>
      <div v-if="activeAssessment" class="active-wrap">
        <p
          v-if="activeAssessment.status === 'queued' && activeAssessment.queuePosition"
          class="mut"
        >
          Queue position: <b>#{{ activeAssessment.queuePosition }}</b> (continues running even if
          you close this tab)
        </p>
        <ScanProgress
          :progress="activeAssessment.progress"
          :current-stage="activeAssessment.currentStage"
          :status="activeAssessment.status"
          :started-at="activeAssessment.startedAt"
          :error-message="activeAssessment.errorMessage"
          :target-url="activeAssessment.targetUrl"
          :retrying="retrying"
          @retry="runRetry"
        />
        <p v-if="retryError" class="form-error" role="alert">{{ retryError }}</p>
      </div>

      <Card title="Past assessments" :icon="ClipboardList">
        <p v-if="pastAssessments.length === 0" class="mut">No past assessments yet.</p>
        <div v-else>
          <div class="tw">
            <table>
              <thead>
                <tr>
                  <th>Target URL</th>
                  <th>Verdict</th>
                  <th>Score</th>
                  <th>Completed</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in pastAssessments" :key="item.id">
                  <td class="mono">{{ item.targetUrl || '—' }}</td>
                  <td>
                    <Chip :variant="item.verdictVariant">
                      {{ item.verdict || item.status }}
                    </Chip>
                  </td>
                  <td>{{ item.score !== null ? `${item.score}%` : '—' }}</td>
                  <td>{{ item.completedAt || item.createdAt }}</td>
                  <td>
                    <Button
                      variant="outline"
                      @click="router.push({ name: 'student-assessment', params: { id: item.id } })"
                    >
                      View
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="totalPages > 1" class="pager">
            <span class="mut">Page {{ page }} of {{ totalPages }} ({{ total }} total)</span>
            <div class="row-actions">
              <Button variant="outline" :disabled="page <= 1" @click="goToPage(page - 1)">
                Previous
              </Button>
              <Button variant="outline" :disabled="page >= totalPages" @click="goToPage(page + 1)">
                Next
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </template>
  </div>
</template>

<style scoped>
.assessments-page {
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
}

.active-wrap {
  display: grid;
  gap: var(--s3);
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
}

td {
  padding: var(--s3) var(--s4);
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
}

.row-actions {
  display: flex;
  gap: var(--s2);
  align-items: center;
  flex-wrap: wrap;
}

.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: var(--s4);
  gap: var(--s3);
  flex-wrap: wrap;
}
</style>
