<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import Button from '@/components/common/Button.vue'
import FormField from '@/components/common/FormField.vue'
import PasswordField from '@/components/common/PasswordField.vue'
import { useSubmit } from '@/composables/useSubmit'
import { getHomeRoute } from '@/router/guards'
import { signInPortal } from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import { ROLES } from '@/utils/roles'

const router = useRouter()
const auth = useAuthStore()

const activeRole = ref(ROLES.STUDENT)
const passwordField = ref(null)
const form = reactive({ username: '', password: '' })
const errors = reactive({ username: '', password: '' })

const idLabel = computed(() =>
  activeRole.value === ROLES.STUDENT ? 'Capstone Group ID' : 'Faculty ID',
)

function selectRole(role) {
  activeRole.value = role
  errors.username = ''
  errors.password = ''
}

function validate() {
  errors.username = form.username.trim()
    ? ''
    : `Enter your ${activeRole.value === ROLES.STUDENT ? 'Capstone Group ID' : 'Faculty ID'}.`
  errors.password = form.password ? '' : 'Enter your password.'
  return !errors.username && !errors.password
}

const { submitting, errorMessage, submit } = useSubmit(async () => {
  const user = await signInPortal({
    role: activeRole.value,
    username: form.username.trim(),
    password: form.password,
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
    <h1>Sign in</h1>
    <p class="page-intro">Choose your role and enter the account credentials from your admin.</p>

    <div class="tabs" role="tablist" aria-label="Account role">
      <button
        type="button"
        role="tab"
        class="tab"
        :class="{ on: activeRole === ROLES.STUDENT }"
        :aria-selected="activeRole === ROLES.STUDENT"
        @click="selectRole(ROLES.STUDENT)"
      >
        Student
      </button>
      <button
        type="button"
        role="tab"
        class="tab"
        :class="{ on: activeRole === ROLES.FACULTY }"
        :aria-selected="activeRole === ROLES.FACULTY"
        @click="selectRole(ROLES.FACULTY)"
      >
        Faculty
      </button>
    </div>

    <FormField
      v-model="form.username"
      :label="idLabel"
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

    <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>

    <Button type="submit" :loading="submitting" loading-label="Signing in...">Sign in</Button>

    <p class="reset-note mut">Need a password reset? Contact your administrator.</p>
  </form>
</template>

<style scoped>
.tabs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--s1);
  padding: var(--s1);
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius-btn);
  margin-bottom: var(--s5);
}

.tab {
  height: 40px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--mut);
  font: 500 15px/24px var(--sans);
  cursor: pointer;
}

.tab.on {
  background: var(--w);
  color: var(--g7);
  box-shadow: 0 1px 2px rgba(15, 42, 28, 0.08);
}

.reset-note {
  margin-top: var(--s4);
  font-size: 13px;
}
</style>
