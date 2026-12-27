<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import QRCode from 'qrcode'
import { KeyRound } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import FormField from '@/components/common/FormField.vue'
import { useSubmit } from '@/composables/useSubmit'
import { getHomeRoute } from '@/router/guards'
import { confirmTotpCode, prepareTotpSetup } from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessage } from '@/utils/errors'
import { isSixDigitCode } from '@/utils/validators'

const router = useRouter()
const auth = useAuthStore()

const isLoading = ref(true)
const loadError = ref('')
const qrImage = ref('')
const secret = ref('')

const form = reactive({ code: '' })
const errors = reactive({ code: '' })

async function loadSetup() {
  isLoading.value = true
  loadError.value = ''
  try {
    const setup = await prepareTotpSetup()
    secret.value = setup.secret
    qrImage.value = await QRCode.toDataURL(setup.otpauthUri, { width: 192, margin: 1 })
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    isLoading.value = false
  }
}

const { submitting, errorMessage, submit } = useSubmit(async () => {
  const user = await confirmTotpCode(form.code.trim())
  auth.setUser(user)
  await router.push(getHomeRoute(user))
})

const { submitting: signingOut, submit: signOut } = useSubmit(async () => {
  await auth.logout()
  await router.push({ name: 'login' })
})

function handleSubmit() {
  if (submitting.value) return
  errors.code = isSixDigitCode(form.code.trim()) ? '' : 'The code must be 6 digits.'
  if (errors.code) return
  submit()
}

onMounted(loadSetup)
</script>

<template>
  <div>
    <h1>Set up two-factor authentication</h1>
    <p class="page-intro">
      Scan the QR code with an authenticator app, then enter the 6-digit code it shows.
    </p>

    <p v-if="isLoading" role="status">Preparing setup...</p>

    <div v-else-if="loadError" class="form-actions">
      <p class="form-error" role="alert">{{ loadError }}</p>
      <Button variant="outline" @click="loadSetup">Try again</Button>
    </div>

    <form v-else novalidate @submit.prevent="handleSubmit">
      <Card title="Scan this code" :icon="KeyRound">
        <img :src="qrImage" width="192" height="192" alt="QR code for the authenticator app" />
        <p class="hint-text">Cannot scan? Enter this key in your app:</p>
        <code class="secret">{{ secret }}</code>
      </Card>

      <FormField
        v-model="form.code"
        label="Authentication code"
        autocomplete="one-time-code"
        inputmode="numeric"
        :maxlength="6"
        :error="errors.code"
      />

      <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>

      <div class="form-actions">
        <Button type="submit" :loading="submitting" loading-label="Verifying...">Verify</Button>
        <Button
          variant="outline"
          :loading="signingOut"
          loading-label="Signing out..."
          @click="signOut"
        >
          Sign out
        </Button>
      </div>
    </form>
  </div>
</template>

<style scoped>
form > :first-child {
  margin-bottom: var(--s4);
}

img {
  display: block;
}

.hint-text {
  color: var(--mut);
  font-size: 13px;
  margin-top: var(--s3);
}

.secret {
  display: block;
  padding: var(--s3) var(--s4);
  background: var(--bg);
  border: 1px dashed var(--line-input);
  border-radius: var(--radius-sm);
  overflow-wrap: anywhere;
  margin-top: var(--s2);
}
</style>
