<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ShieldAlert, ShieldCheck } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import ScanProgress from '@/components/common/ScanProgress.vue'
import { usePolling } from '@/composables/usePolling'
import { useSubmit } from '@/composables/useSubmit'
import { beginUrlAssessment, getAssessmentDetail } from '@/services/assessmentService'
import { getErrorMessage } from '@/utils/errors'

const route = useRoute()
const router = useRouter()

const assessment = ref(null)
const loading = ref(true)
const loadError = ref('')

const isRunningOrError = computed(
  () =>
    assessment.value?.status === 'queued' ||
    assessment.value?.status === 'running' ||
    assessment.value?.status === 'error',
)

const { start: startPolling, stop: stopPolling } = usePolling(loadAssessment)

async function loadAssessment() {
  loadError.value = ''
  try {
    const data = await getAssessmentDetail(route.params.id)
    assessment.value = data
    if (data.status === 'queued' || data.status === 'running') {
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
  if (!assessment.value?.targetUrl) {
    await router.push({ name: 'student-assessments' })
    return
  }
  const next = await beginUrlAssessment()
  await router.replace({ name: 'student-assessment', params: { id: next.id } })
  assessment.value = next
  startPolling()
})

onMounted(loadAssessment)
</script>

<template>
  <div class="assessment-page">
    <p v-if="loading" class="mut" role="status">Loading assessment...</p>
    <div v-else-if="loadError" class="row-actions">
      <p class="form-error" role="alert">{{ loadError }}</p>
      <Button variant="outline" @click="loadAssessment">Retry</Button>
    </div>

    <template v-else-if="assessment">
      <template v-if="isRunningOrError">
        <ScanProgress
          :progress="assessment.progress"
          :current-stage="assessment.currentStage"
          :status="assessment.status"
          :started-at="assessment.startedAt"
          :error-message="assessment.errorMessage"
          :target-url="assessment.targetUrl"
          :retrying="retrying"
          @retry="runRetry"
        />
        <p v-if="retryError" class="form-error" role="alert">{{ retryError }}</p>
      </template>

      <template v-else>
        <section class="score" aria-label="Assessment score">
          <div class="n">{{ assessment.score }}%</div>
          <div class="m">
            <div>
              <small>Verdict</small>
              <Chip :variant="assessment.verdictVariant">{{ assessment.verdict }}</Chip>
            </div>
            <div>
              <small>Coverage</small>
              <b>{{ assessment.coverage }}%</b>
            </div>
            <div>
              <small>Target</small>
              <span class="mono">{{ assessment.targetUrl || 'ZIP code analysis' }}</span>
            </div>
            <div v-if="assessment.skippedFolders?.length">
              <small>Skipped folders (hashing &amp; Semgrep)</small>
              <span class="mono">{{ assessment.skippedFolders.join(', ') }}</span>
            </div>
          </div>
          <p>
            A pass means the system met the baseline when scanned. It does not prove there are no
            vulnerabilities.
          </p>
        </section>

        <Card title="Control results" :icon="ShieldCheck">
          <div class="tw">
            <table>
              <thead>
                <tr>
                  <th>Control</th>
                  <th>Severity</th>
                  <th>Weight</th>
                  <th>Result</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in assessment.controlResults" :key="row.controlId">
                  <td>
                    <span class="mono">{{ row.controlId }}</span> — {{ row.controlName }}
                  </td>
                  <td>{{ row.severity }}</td>
                  <td>{{ row.weight }}</td>
                  <td>
                    <Chip :variant="row.resultMeta.variant">{{ row.resultMeta.label }}</Chip>
                  </td>
                  <td>{{ row.reason }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Findings and evidence" :icon="ShieldAlert">
          <p v-if="assessment.findings.length === 0" class="mut">
            No findings reported by this scan.
          </p>
          <ul v-else class="findings">
            <li v-for="f in assessment.findings" :key="f.id">
              <b
                ><span class="mono">{{ f.controlId }}</span> ({{ f.tool }} / {{ f.ruleId }})</b
              >
              <div class="mono mut">{{ f.line ? `${f.location}:${f.line}` : f.location }}</div>
              <p>{{ f.evidence }}</p>
            </li>
          </ul>
        </Card>
      </template>
    </template>
  </div>
</template>

<style scoped>
.assessment-page {
  display: grid;
  gap: var(--s5);
}

.score {
  background: var(--g9);
  color: var(--w);
  border-radius: var(--radius-md);
  padding: var(--s5);
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--s6);
  align-items: center;
}

.score .n {
  font-size: 56px;
  line-height: 64px;
  font-weight: 600;
}

.score .m {
  display: flex;
  gap: var(--s6);
  flex-wrap: wrap;
}

.score small {
  display: block;
  color: #c9ddd0;
}

.score p {
  color: #c9ddd0;
  font-size: 13px;
  grid-column: 1 / -1;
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
}

.findings {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--s4);
}

.row-actions {
  display: flex;
  gap: var(--s3);
  align-items: center;
  flex-wrap: wrap;
}
</style>
