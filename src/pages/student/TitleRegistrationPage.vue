<script setup>
import { onMounted, reactive, ref } from 'vue'
import { AlertTriangle, BookOpen, CheckCircle2 } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import FormField from '@/components/common/FormField.vue'
import Stepper from '@/components/common/Stepper.vue'
import { useSubmit } from '@/composables/useSubmit'
import { getStudentTitle, saveStudentTitle } from '@/services/titleService'
import { getErrorMessage } from '@/utils/errors'

const REGISTRATION_STEPS = ['Registration', 'Verification', 'Authorization', 'Ready to Scan']
const MAX_TITLE_LENGTH = 250
const MAX_DESCRIPTION_LENGTH = 1000

const state = ref(null)
const loading = ref(true)
const loadError = ref('')
const similarityWarning = ref('')

const form = reactive({ title: '', description: '' })
const fieldErrors = reactive({ title: '', description: '' })

function syncFormFromState(nextState) {
  state.value = nextState
  if (nextState.title) {
    form.title = nextState.title.title
    form.description = nextState.title.description
  }
}

async function loadTitle() {
  loading.value = true
  loadError.value = ''
  try {
    syncFormFromState(await getStudentTitle())
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function validate() {
  const cleanTitle = form.title.trim()
  const cleanDesc = form.description.trim()
  if (!cleanTitle) {
    fieldErrors.title = 'Enter your capstone title.'
  } else if (cleanTitle.length > MAX_TITLE_LENGTH) {
    fieldErrors.title = `Title must be at most ${MAX_TITLE_LENGTH} characters.`
  } else {
    fieldErrors.title = ''
  }

  if (!cleanDesc) {
    fieldErrors.description = 'Enter a short description.'
  } else if (cleanDesc.length > MAX_DESCRIPTION_LENGTH) {
    fieldErrors.description = `Description must be at most ${MAX_DESCRIPTION_LENGTH} characters.`
  } else {
    fieldErrors.description = ''
  }
  return !fieldErrors.title && !fieldErrors.description
}

const {
  submitting,
  errorMessage: submitError,
  submit,
} = useSubmit(async () => {
  const updated = await saveStudentTitle({ title: form.title, description: form.description })
  similarityWarning.value = updated.similarityWarning
  syncFormFromState(updated)
})

function handleSubmit() {
  if (submitting.value || !state.value?.canSubmit || !validate()) return
  submit()
}

onMounted(loadTitle)
</script>

<template>
  <div class="title-page">
    <Stepper :steps="REGISTRATION_STEPS" :current="1" />

    <p v-if="loading" class="mut" role="status">Loading title registration...</p>
    <div v-else-if="loadError" class="error-box">
      <p class="form-error" role="alert">{{ loadError }}</p>
      <Button variant="outline" @click="loadTitle">Retry</Button>
    </div>

    <template v-else-if="state">
      <Card title="Adviser and status" :icon="CheckCircle2">
        <dl class="kv">
          <dt>Assigned adviser</dt>
          <dd>{{ state.adviserName || 'Not assigned yet' }}</dd>
          <dt>Title status</dt>
          <dd>
            <Chip v-if="state.title" :variant="state.title.statusMeta.variant">
              {{ state.title.statusMeta.label }}
            </Chip>
            <span v-else class="mut">Not submitted yet</span>
          </dd>
          <template v-if="state.title">
            <dt>Submitted by</dt>
            <dd>{{ state.title.submittedByName || 'Group member' }}</dd>
            <dt>Submitted on</dt>
            <dd>{{ state.title.submittedAt }}</dd>
          </template>
        </dl>

        <p v-if="!state.adviserName" class="notice-warn">
          <AlertTriangle :size="18" aria-hidden="true" />
          An adviser must be assigned by your administrator before you can submit a title.
        </p>
        <p v-else-if="state.title?.status !== 'approved'" class="mut lock-note">
          Scans stay locked until your adviser approves your capstone title.
        </p>

        <div v-if="state.title?.facultyRemarks" class="remarks-box">
          <b>Adviser remarks</b>
          <p>{{ state.title.facultyRemarks }}</p>
        </div>
      </Card>

      <p v-if="similarityWarning" class="similarity-warn" role="status">
        <AlertTriangle :size="18" aria-hidden="true" />
        {{ similarityWarning }}
      </p>

      <Card title="Capstone title" :icon="BookOpen">
        <form v-if="state.canSubmit" novalidate @submit.prevent="handleSubmit">
          <FormField
            v-model="form.title"
            label="Capstone title"
            :maxlength="MAX_TITLE_LENGTH"
            :error="fieldErrors.title"
          />

          <div class="fld">
            <label for="title-description">Short description</label>
            <textarea
              id="title-description"
              v-model="form.description"
              class="in textarea"
              :maxlength="MAX_DESCRIPTION_LENGTH"
              :aria-invalid="fieldErrors.description ? 'true' : 'false'"
            ></textarea>
            <p v-if="fieldErrors.description" class="err" role="alert">
              {{ fieldErrors.description }}
            </p>
          </div>

          <p v-if="submitError" class="form-error" role="alert">{{ submitError }}</p>

          <Button type="submit" :loading="submitting" loading-label="Saving...">
            {{ state.title?.status === 'returned' ? 'Resubmit title' : 'Submit title' }}
          </Button>
        </form>

        <dl v-else-if="state.title" class="kv">
          <dt>Capstone title</dt>
          <dd>{{ state.title.title }}</dd>
          <dt>Short description</dt>
          <dd>{{ state.title.description }}</dd>
        </dl>
        <p v-else class="mut">Submission is unavailable until an adviser is assigned.</p>
      </Card>
    </template>
  </div>
</template>

<style scoped>
.title-page {
  display: grid;
  gap: var(--s5);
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

.notice-warn,
.similarity-warn {
  display: flex;
  align-items: center;
  gap: var(--s2);
  margin-top: var(--s4);
  padding: var(--s3) var(--s4);
  background: var(--chip-review-bg);
  color: var(--chip-review-text);
  border-radius: var(--radius-sm);
}

.similarity-warn {
  margin-top: 0;
}

.lock-note {
  margin-top: var(--s4);
}

.remarks-box {
  margin-top: var(--s4);
  padding: var(--s3) var(--s4);
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
}

.fld {
  display: grid;
  gap: var(--s1);
  margin-bottom: var(--s4);
}

.fld label {
  font-weight: 500;
}

.in {
  width: 100%;
  padding: var(--s3);
  border: 1px solid var(--line-input);
  border-radius: var(--radius-sm);
  font: inherit;
  color: var(--ink);
  background: var(--w);
}

.textarea {
  height: 112px;
  resize: vertical;
}

.in[aria-invalid='true'] {
  border-color: var(--error);
}

.err {
  color: var(--error);
  font-size: 13px;
  line-height: 16px;
}
</style>
