<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CheckCircle2, Play } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import Stepper from '@/components/common/Stepper.vue'
import { useSubmit } from '@/composables/useSubmit'
import { beginUrlAssessment, getAssessmentsList } from '@/services/assessmentService'
import { getVerificationState } from '@/services/verificationService'
import { getErrorMessage } from '@/utils/errors'

const STEPS = ['Registration', 'Verification', 'Authorization', 'Ready to Scan']

const router = useRouter()
const state = ref(null)
const hasActiveScan = ref(false)
const loading = ref(true)
const loadError = ref('')

async function loadReadiness() {
  loading.value = true
  loadError.value = ''
  try {
    const [next, assessments] = await Promise.all([
      getVerificationState(),
      getAssessmentsList({ page: 1, pageSize: 1 }),
    ])
    if (!next.titleApproved) {
      await router.replace({ name: 'student-register-title' })
      return
    }
    if (!next.canAccessReady) {
      await router.replace({ name: 'student-verification' })
      return
    }
    state.value = next
    hasActiveScan.value = assessments.hasActiveScan
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

const {
  submitting,
  errorMessage: startError,
  submit: runStart,
} = useSubmit(async () => {
  const assessment = await beginUrlAssessment()
  await router.push({ name: 'student-assessment', params: { id: assessment.id } })
})

function handleStart() {
  if (submitting.value || state.value?.scanChoice !== 'url') return
  runStart()
}

onMounted(loadReadiness)
</script>

<template>
  <div class="ready-page">
    <Stepper :steps="STEPS" :current="state?.currentStep ?? 4" />

    <p v-if="loading" class="mut" role="status">Checking scan readiness...</p>
    <div v-else-if="loadError" class="row-actions">
      <p class="form-error" role="alert">{{ loadError }}</p>
      <Button variant="outline" @click="loadReadiness">Retry</Button>
    </div>

    <Card v-else-if="state" title="Ready to scan summary" :icon="CheckCircle2">
      <dl class="kv">
        <dt>Capstone title</dt>
        <dd>
          <b>{{ state.titleText }}</b>
        </dd>
        <dt>Scan mode</dt>
        <dd>
          <Chip v-if="state.scanChoice === 'zip_only'" variant="review">
            Not deployed (ZIP only) — Incomplete verdict until deployed
          </Chip>
          <span v-else class="mono">{{ state.targetUrl }}</span>
        </dd>
        <dt>URL verification</dt>
        <dd>
          <Chip :variant="state.scanChoice === 'zip_only' ? 'na' : 'pass'">
            {{ state.scanChoice === 'zip_only' ? 'Skipped (ZIP only)' : 'Verified' }}
          </Chip>
        </dd>
        <dt>ZIP token</dt>
        <dd>
          {{
            state.zipPayload
              ? 'capstone.json ready'
              : 'Generate on Verification page before ZIP upload'
          }}
        </dd>
        <dt>Authorized by</dt>
        <dd>{{ state.declaredByName }} on {{ state.declaredAt }}</dd>
      </dl>

      <p v-if="startError" class="form-error" role="alert">{{ startError }}</p>

      <div class="actions">
        <Button variant="outline" @click="router.push({ name: 'student-verification' })">
          Back to Verification
        </Button>
        <Button
          :disabled="state.scanChoice !== 'url' || hasActiveScan"
          :loading="submitting"
          loading-label="Starting..."
          @click="handleStart"
        >
          <Play :size="18" aria-hidden="true" />
          Start Assessment
        </Button>
      </div>
      <p v-if="hasActiveScan" class="mut note">
        A scan is already queued or running. Check the Assessments page for live progress.
      </p>
      <p v-else-if="state.scanChoice === 'zip_only'" class="mut note">
        ZIP scanning is not built yet.
      </p>
    </Card>
  </div>
</template>

<style scoped>
.ready-page {
  display: grid;
  gap: var(--s5);
}

.kv {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: var(--s2) var(--s4);
  margin-bottom: var(--s5);
}

.kv dt {
  color: var(--mut);
}

.kv dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.actions,
.row-actions {
  display: flex;
  gap: var(--s3);
  flex-wrap: wrap;
  align-items: center;
}

.note {
  margin-top: var(--s3);
}
</style>
