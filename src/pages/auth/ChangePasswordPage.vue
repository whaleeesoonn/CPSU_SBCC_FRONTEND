<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import Button from '@/components/common/Button.vue'
import PasswordField from '@/components/common/PasswordField.vue'
import { useSubmit } from '@/composables/useSubmit'
import { getHomeRoute } from '@/router/guards'
import { updatePassword } from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@/utils/validators'

const router = useRouter()
const auth = useAuthStore()

const currentField = ref(null)
const newField = ref(null)
const confirmField = ref(null)
const form = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const errors = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })

function getNewPasswordError() {
  if (form.newPassword.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (form.newPassword.length > MAX_PASSWORD_LENGTH) {
    return `Use at most ${MAX_PASSWORD_LENGTH} characters.`
  }
  if (form.newPassword === form.currentPassword) return 'Choose a different password.'
  return ''
}

function validate() {
  errors.currentPassword = form.currentPassword ? '' : 'Enter your current password.'
  errors.newPassword = getNewPasswordError()
  errors.confirmPassword =
    form.confirmPassword === form.newPassword ? '' : 'The passwords do not match.'
  return !errors.currentPassword && !errors.newPassword && !errors.confirmPassword
}

const { submitting, errorMessage, submit } = useSubmit(async () => {
  const user = await updatePassword({
    currentPassword: form.currentPassword,
    newPassword: form.newPassword,
  })
  auth.setUser(user)
  await router.push(getHomeRoute(user))
})

const { submitting: signingOut, submit: signOut } = useSubmit(async () => {
  await auth.logout()
  await router.push({ name: 'login' })
})

function handleSubmit() {
  currentField.value?.hide()
  newField.value?.hide()
  confirmField.value?.hide()
  if (submitting.value || !validate()) return
  submit()
}
</script>

<template>
  <form novalidate @submit.prevent="handleSubmit">
    <h1>Change password</h1>
    <p class="page-intro">
      You must choose a new password before you continue. Use at least
      {{ MIN_PASSWORD_LENGTH }} characters.
    </p>

    <PasswordField
      ref="currentField"
      v-model="form.currentPassword"
      label="Current password"
      autocomplete="current-password"
      :error="errors.currentPassword"
    />
    <PasswordField
      ref="newField"
      v-model="form.newPassword"
      label="New password"
      autocomplete="new-password"
      :error="errors.newPassword"
    />
    <PasswordField
      ref="confirmField"
      v-model="form.confirmPassword"
      label="Confirm new password"
      autocomplete="new-password"
      :error="errors.confirmPassword"
    />

    <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>

    <div class="form-actions">
      <Button type="submit" :loading="submitting" loading-label="Saving...">
        Change password
      </Button>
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
</template>
