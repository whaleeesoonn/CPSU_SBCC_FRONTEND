<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import Button from '@/components/common/Button.vue'
import { useSubmit } from '@/composables/useSubmit'
import { getHomeRoute } from '@/router/guards'
import { chooseActiveMember, getGroupMembers } from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessage } from '@/utils/errors'

const router = useRouter()
const auth = useAuthStore()

const members = ref([])
const selectedId = ref(null)
const isLoading = ref(true)
const loadError = ref('')
const selectionError = ref('')

async function loadMembers() {
  isLoading.value = true
  loadError.value = ''
  try {
    members.value = await getGroupMembers()
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    isLoading.value = false
  }
}

const { submitting, errorMessage, submit } = useSubmit(async () => {
  const user = await chooseActiveMember(selectedId.value)
  auth.setUser(user)
  await router.push(getHomeRoute(user))
})

const { submitting: signingOut, submit: signOut } = useSubmit(async () => {
  await auth.logout()
  await router.push({ name: 'login' })
})

function handleSubmit() {
  if (submitting.value) return
  if (!selectedId.value) {
    selectionError.value = 'Select the group member using this account.'
    return
  }
  selectionError.value = ''
  submit()
}

onMounted(loadMembers)
</script>

<template>
  <div>
    <h1>Who is using the account?</h1>
    <p class="page-intro">
      Select your name. This is recorded with every submission and scan in this session.
    </p>

    <p v-if="isLoading" class="mut" role="status">Loading group members...</p>

    <div v-else-if="loadError" class="form-actions">
      <p class="form-error" role="alert">{{ loadError }}</p>
      <Button variant="outline" @click="loadMembers">Retry</Button>
    </div>

    <div v-else-if="members.length === 0" class="form-actions">
      <p class="mut">No members found for this group. Contact your administrator.</p>
      <Button
        variant="outline"
        :loading="signingOut"
        loading-label="Signing out..."
        @click="signOut"
      >
        Sign out
      </Button>
    </div>

    <form v-else novalidate @submit.prevent="handleSubmit">
      <fieldset class="member-choices">
        <legend class="sr-only">Group members</legend>
        <label
          v-for="member in members"
          :key="member.id"
          class="choice"
          :class="{ selected: selectedId === member.id }"
        >
          <input
            v-model="selectedId"
            type="radio"
            name="active_member"
            :value="member.id"
            @change="selectionError = ''"
          />
          <span>
            <b>{{ member.fullName }}</b>
            <small class="mono mut">{{ member.studentNumber }}</small>
          </span>
        </label>
      </fieldset>

      <p v-if="selectionError || errorMessage" class="form-error" role="alert">
        {{ selectionError || errorMessage }}
      </p>

      <div class="form-actions">
        <Button type="submit" :loading="submitting" loading-label="Continuing...">Continue</Button>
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
.member-choices {
  border: none;
  padding: 0;
  display: grid;
  gap: var(--s3);
  margin-bottom: var(--s4);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.choice {
  display: flex;
  align-items: center;
  gap: var(--s3);
  padding: var(--s4);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--w);
  cursor: pointer;
}

.choice:hover {
  background: var(--bg);
}

.choice.selected {
  background: var(--mint);
  border-color: var(--g7);
}

.choice input {
  width: 20px;
  height: 20px;
  accent-color: var(--g7);
}

.choice b,
.choice small {
  display: block;
}
</style>
