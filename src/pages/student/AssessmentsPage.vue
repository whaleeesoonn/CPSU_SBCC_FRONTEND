<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ClipboardList, Play, Upload } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import ScanProgress from '@/components/common/ScanProgress.vue'
import { usePolling } from '@/composables/usePolling'
import { useSubmit } from '@/composables/useSubmit'
import {
  beginUrlAssessment,
  beginZipAssessment,
  getAssessmentsList,
  validateZipFile,
} from '@/services/assessmentService'
import { getErrorMessage } from '@/utils/errors'

const PAGE_SIZE = 20
const router = useRouter()

const items = ref([])
const total = ref(0)
const page = ref(1)
const hasActiveScan = ref(false)
const zipLimits = ref({ maxZipSizeMb: 100, maxZipExtractedMb: 400, maxFiles: 50000 })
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
    if (res.zipLimits) zipLimits.value = res.zipLimits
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

const selectedFile = ref(null)
const fileInputRef = ref(null)
const fileError = ref('')
const uploadProgress = ref(0)

const {
  submitting: uploadingZip,
  errorMessage: uploadError,
  submit: runZipUpload,
} = useSubmit(async () => {
  const validationError = validateZipFile(selectedFile.value, zipLimits.value.maxZipSizeMb)
  if (validationError) {
    fileError.value = validationError
    return
  }
  uploadProgress.value = 0
  try {
    const created = await beginZipAssessment(selectedFile.value, {
      maxZipSizeMb: zipLimits.value.maxZipSizeMb,
      onProgress(pct) {
        uploadProgress.value = pct
      },
    })
    selectedFile.value = null
    if (fileInputRef.value) fileInputRef.value.value = ''
    await router.push({ name: 'student-assessment', params: { id: created.id } })
  } finally {
    uploadProgress.value = 0
  }
})

function handleFileChange(event) {
  const file = event.target.files?.[0] || null
  selectedFile.value = file
  fileError.value = file ? validateZipFile(file, zipLimits.value.maxZipSizeMb) : ''
}

const {
  submitting: retrying,
  errorMessage: retryError,
  submit: runRetry,
} = useSubmit(async () => {
  if (!activeAssessment.value?.targetUrl) {
    fileInputRef.value?.focus()
    return
  }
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
      <p>Track active scans, upload a source ZIP, and review past security assessments.</p>
      <Button
        variant="outline"
        :disabled="hasActiveScan"
        @click="router.push({ name: 'student-ready' })"
      >
        <Play :size="18" aria-hidden="true" />
        Start URL Assessment
      </Button>
    </div>

    <Card title="Upload source ZIP for code analysis" :icon="Upload">
      <form class="zip-form" novalidate @submit.prevent="runZipUpload">
        <div class="zip-row">
          <div class="field">
            <label for="zip-upload-input">
              Project archive (.zip, max {{ zipLimits.maxZipSizeMb }} MB)
            </label>
            <input
              id="zip-upload-input"
              ref="fileInputRef"
              type="file"
              accept=".zip,application/zip"
              :disabled="hasActiveScan || uploadingZip"
              @change="handleFileChange"
            />
            <p class="mut">
              Include <span class="mono">capstone.json</span> at the archive root. Generate it on
              the Verification page.
            </p>
            <div v-if="uploadingZip" class="upload-progress">
              <span class="mut">Uploading ZIP: {{ uploadProgress }}%</span>
              <div
                class="upload-track"
                role="progressbar"
                aria-label="ZIP upload progress"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="uploadProgress"
              >
                <div class="upload-fill" :style="{ width: `${uploadProgress}%` }"></div>
              </div>
            </div>
            <p v-if="fileError || uploadError" class="form-error" role="alert">
              {{ fileError || uploadError }}
            </p>
          </div>
          <Button
            type="submit"
            :disabled="hasActiveScan || !selectedFile || Boolean(fileError)"
            :loading="uploadingZip"
            loading-label="Uploading..."
          >
            <Upload :size="18" aria-hidden="true" />
            Upload &amp; Scan ZIP
          </Button>
        </div>
      </form>
    </Card>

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
                  <th>Target</th>
                  <th>Verdict</th>
                  <th>Score</th>
                  <th>Completed</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in pastAssessments" :key="item.id">
                  <td class="mono">{{ item.targetUrl || 'ZIP code analysis' }}</td>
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

.zip-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--s4);
  flex-wrap: wrap;
}

.field {
  display: grid;
  gap: var(--s2);
  flex: 1;
  min-width: 240px;
}

.field label {
  font-weight: 500;
}

.field input[type='file'] {
  padding: var(--s2);
  border: 1px solid var(--line-input);
  border-radius: var(--radius-sm);
  background: var(--w);
}

.upload-progress {
  display: grid;
  gap: var(--s1);
}

.upload-track {
  height: 8px;
  border-radius: 999px;
  background: var(--mint);
  overflow: hidden;
}

.upload-fill {
  height: 100%;
  background: var(--g7);
  transition: width 0.15s ease;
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
