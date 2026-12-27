<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import Button from '@/components/common/Button.vue'
import FormField from '@/components/common/FormField.vue'
import PasswordField from '@/components/common/PasswordField.vue'
import { useSubmit } from '@/composables/useSubmit'
import { getHomeRoute } from '@/router/guards'
import { signInAdmin } from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import { isSixDigitCode } from '@/utils/validators'

const router = useRouter()
const auth = useAuthStore()

const passwordField = ref(null)
const form = reactive({ username: '', password: '', code: '' })
const errors = reactive({ username: '', password: '', code: '' })

function validate() {
  errors.username = form.username.trim() ? '' : 'Enter your username.'
  errors.password = form.password ? '' : 'Enter your password.'
  // The code is optional only on the very first sign in. The server decides if it is needed.
  const code = form.code.trim()
  errors.code = !code || isSixDigitCode(code) ? '' : 'The code must be 6 digits.'
  return !errors.username && !errors.password && !errors.code
}

const { submitting, errorMessage, submit } = useSubmit(async () => {
  const user = await signInAdmin({
    username: form.username.trim(),
    password: form.password,
    code: form.code.trim(),
  })
  auth.setUser(user)
  await router.push(getHomeRoute(user))
})

function handleSubmit() {
  passwordField.value?.hide()
  if (submitting.value || !validate()) return
  submit()
}
</script>

<template>
  <form novalidate @submit.prevent="handleSubmit">
    <h1>Administrator sign in</h1>
    <p class="page-intro">Enter your username, password and 6-digit authentication code.</p>

    <FormField
      v-model="form.username"
      label="Username"
      autocomplete="username"
      :error="errors.username"
    />
    <PasswordField
      ref="passwordField"
      v-model="form.password"
      label="Password"
      autocomplete="current-password"
      :error="errors.password"
    />
    <FormField
      v-model="form.code"
      label="Authentication code"
      autocomplete="one-time-code"
      inputmode="numeric"
      :maxlength="6"
      hint="Leave this empty the first time you sign in. You will set up the code next."
      :error="errors.code"
    />

    <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>

    <Button type="submit" :loading="submitting" loading-label="Signing in...">Sign in</Button>
  </form>
</template>
