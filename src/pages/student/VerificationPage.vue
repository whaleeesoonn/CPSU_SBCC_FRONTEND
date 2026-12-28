<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { AlertTriangle, Copy, Download, FileCode2, Globe, ShieldCheck } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import FormField from '@/components/common/FormField.vue'
import Stepper from '@/components/common/Stepper.vue'
import { useSubmit } from '@/composables/useSubmit'
import {
  checkUrlVerification,
  generateZipToken,
  getVerificationState,
  saveUrlTarget,
  submitOwnershipDeclaration,
} from '@/services/verificationService'
import { getErrorMessage } from '@/utils/errors'

const STEPS = ['Registration', 'Verification', 'Authorization', 'Ready to Scan']

const router = useRouter()
const state = ref(null)
const loading = ref(true)
const loadError = ref('')

const targetUrl = ref('')
const isLocalhost = ref(false)
const urlInputError = ref('')

const declarationChecked = ref(false)
const declarationError = ref('')
const copiedTarget = ref('')

function syncFromState(nextState) {
  state.value = nextState
  if (nextState.targetUrl) targetUrl.value = nextState.targetUrl
  isLocalhost.value = nextState.isLocalhost
  declarationChecked.value = nextState.declaredOwnership
}

async function loadState() {
  loading.value = true
  loadError.value = ''
  try {
    syncFromState(await getVerificationState())
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

const {
  submitting: savingUrl,
  errorMessage: urlSaveError,
  submit: runSaveUrl,
} = useSubmit(async () => {
  syncFromState(await saveUrlTarget({ targetUrl: targetUrl.value, isLocalhost: isLocalhost.value }))
})

function handleSaveUrl() {
  if (savingUrl.value) return
  if (!isLocalhost.value && !targetUrl.value.trim()) {
    urlInputError.value = 'Enter your deployed URL or choose localhost.'
    return
  }
  urlInputError.value = ''
  runSaveUrl()
}

const {
  submitting: verifyingUrl,
  errorMessage: verifyError,
  submit: runVerifyUrl,
} = useSubmit(async () => {
  syncFromState(await checkUrlVerification())
})

const {
  submitting: issuingZip,
  errorMessage: zipError,
  submit: runIssueZip,
} = useSubmit(async () => {
  syncFromState(await generateZipToken())
})

const {
  submitting: declaring,
  errorMessage: declareApiError,
  submit: runDeclare,
} = useSubmit(async () => {
  syncFromState(await submitOwnershipDeclaration(declarationChecked.value))
})

function handleDeclare() {
  if (declaring.value) return
  if (!declarationChecked.value) {
    declarationError.value = 'Check the box to confirm ownership and permission to scan.'
    return
  }
  declarationError.value = ''
  runDeclare()
}

async function copyText(text, key) {
  try {
    await navigator.clipboard.writeText(text)
    copiedTarget.value = key
  } catch {
    copiedTarget.value = ''
  }
}

function downloadText(filename, content, mimeType = 'text/plain') {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

onMounted(loadState)
</script>

<template>
  <div class="verify-page">
    <Stepper :steps="STEPS" :current="state?.currentStep ?? 2" />

    <p v-if="loading" class="mut" role="status">Loading verification status...</p>
    <div v-else-if="loadError" class="row-actions">
      <p class="form-error" role="alert">{{ loadError }}</p>
      <Button variant="outline" @click="loadState">Retry</Button>
    </div>

    <Card
      v-else-if="state && !state.titleApproved"
      title="Title approval required"
      :icon="AlertTriangle"
    >
      <p class="mut">
        Your capstone title must be approved by your faculty adviser before you can verify
        ownership.
      </p>
    </Card>

    <template v-else-if="state">
      <Card title="Website information and URL verification" :icon="Globe">
        <form novalidate @submit.prevent="handleSaveUrl">
          <label class="chk">
            <input v-model="isLocalhost" type="checkbox" />
            <span>
              Not deployed (ZIP only) — skips URL verification; web controls stay Not Checked and
              the verdict will be Incomplete until deployed.
            </span>
          </label>

          <FormField
            v-if="!isLocalhost"
            v-model="targetUrl"
            label="Deployed website URL"
            hint="Use http:// or https:// (for example https://your-group.example.com)."
            :error="urlInputError"
          />

          <p v-if="urlSaveError" class="form-error" role="alert">{{ urlSaveError }}</p>

          <Button type="submit" variant="outline" :loading="savingUrl" loading-label="Saving...">
            {{ isLocalhost ? 'Save ZIP-only choice' : 'Generate URL token' }}
          </Button>
        </form>

        <div v-if="state.isLocalhost" class="status-box">
          <Chip variant="na">Not deployed (ZIP only) — verdict will be Incomplete</Chip>
        </div>

        <div v-else-if="state.urlToken" class="token-box">
          <div class="status-row">
            <Chip :variant="state.urlVerified ? 'pass' : 'review'">
              {{ state.urlVerified ? 'Verified' : 'Not verified yet' }}
            </Chip>
            <span class="mut">Expires: {{ state.urlExpiresAt }}</span>
          </div>
          <p class="mut">
            Place this exact file at <code class="mono">/.well-known/capstone-verify.txt</code> on
            <span class="mono">{{ state.targetUrl }}</span>:
          </p>
          <code class="tok">{{ state.urlToken }}</code>
          <div class="row-actions">
            <Button variant="outline" @click="copyText(state.urlToken, 'url')">
              <Copy :size="16" aria-hidden="true" />
              {{ copiedTarget === 'url' ? 'Copied' : 'Copy token' }}
            </Button>
            <Button variant="outline" @click="downloadText('capstone-verify.txt', state.urlToken)">
              <Download :size="16" aria-hidden="true" />
              Download capstone-verify.txt
            </Button>
            <Button :loading="verifyingUrl" loading-label="Verifying..." @click="runVerifyUrl">
              Verify URL
            </Button>
          </div>
          <p v-if="verifyError" class="form-error" role="alert">{{ verifyError }}</p>
        </div>
      </Card>

      <Card title="Repository and ZIP token (capstone.json)" :icon="FileCode2">
        <p class="mut">
          Place <code class="mono">capstone.json</code> in the root of your project ZIP before
          uploading. Each ZIP token is single-use and expires in 24 hours.
        </p>

        <div class="row-actions" style="margin-top: var(--s3)">
          <Button
            variant="outline"
            :loading="issuingZip"
            loading-label="Generating..."
            @click="runIssueZip"
          >
            {{ state.zipPayload ? 'Regenerate ZIP token' : 'Generate ZIP token' }}
          </Button>
        </div>
        <p v-if="zipError" class="form-error" role="alert">{{ zipError }}</p>

        <div v-if="state.zipPayload" class="token-box">
          <div class="status-row">
            <Chip :variant="state.zipUsed ? 'na' : 'pass'">
              {{ state.zipUsed ? 'Used' : 'Ready (single-use)' }}
            </Chip>
            <span class="mut">Expires: {{ state.zipExpiresAt }}</span>
          </div>
          <pre class="tok">{{ state.zipPayload }}</pre>
          <div class="row-actions">
            <Button variant="outline" @click="copyText(state.zipPayload, 'zip')">
              <Copy :size="16" aria-hidden="true" />
              {{ copiedTarget === 'zip' ? 'Copied' : 'Copy JSON' }}
            </Button>
            <Button
              variant="outline"
              @click="downloadText('capstone.json', state.zipPayload, 'application/json')"
            >
              <Download :size="16" aria-hidden="true" />
              Download capstone.json
            </Button>
          </div>
        </div>
      </Card>

      <Card title="Ownership and permission" :icon="ShieldCheck">
        <p v-if="!state.canAccessAuthorization" class="mut">
          Complete URL verification or choose "Not deployed (ZIP only)" above before authorizing.
        </p>
        <form v-else novalidate @submit.prevent="handleDeclare">
          <label class="chk">
            <input v-model="declarationChecked" type="checkbox" @change="declarationError = ''" />
            <span>
              We confirm that this capstone project is our group's own work and we authorize the CCS
              Security Compliance Checker to scan the declared ZIP archive and URL.
            </span>
          </label>
          <p v-if="declarationError || declareApiError" class="form-error" role="alert">
            {{ declarationError || declareApiError }}
          </p>
          <p v-if="state.declaredOwnership" class="ok-note">
            Declared by <b>{{ state.declaredByName }}</b> on {{ state.declaredAt }}.
          </p>
          <div class="row-actions">
            <Button type="submit" :loading="declaring" loading-label="Saving...">
              {{ state.declaredOwnership ? 'Update declaration' : 'Confirm ownership' }}
            </Button>
            <Button
              v-if="state.canAccessReady"
              variant="outline"
              @click="router.push({ name: 'student-ready' })"
            >
              Continue to Ready to Scan
            </Button>
          </div>
        </form>
      </Card>
    </template>
  </div>
</template>

<style scoped>
.verify-page {
  display: grid;
  gap: var(--s5);
}

.chk {
  display: flex;
  gap: var(--s3);
  align-items: flex-start;
  margin-bottom: var(--s4);
  cursor: pointer;
}

.chk input {
  width: 20px;
  height: 20px;
  margin-top: 2px;
  accent-color: var(--g7);
  flex: none;
}

.token-box,
.status-box {
  margin-top: var(--s4);
  padding-top: var(--s4);
  border-top: 1px solid var(--line);
  display: grid;
  gap: var(--s3);
}

.status-row {
  display: flex;
  align-items: center;
  gap: var(--s3);
  flex-wrap: wrap;
}

.tok {
  display: block;
  padding: var(--s3) var(--s4);
  background: var(--bg);
  border: 1px dashed var(--line-input);
  border-radius: var(--radius-sm);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  font-family: var(--mono);
  font-size: 13px;
}

.row-actions {
  display: flex;
  gap: var(--s2);
  flex-wrap: wrap;
  align-items: center;
}

.ok-note {
  color: var(--chip-pass-text);
  margin-bottom: var(--s3);
}
</style>
