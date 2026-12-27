<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Copy, GraduationCap, KeyRound, Search, UserPlus } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import FormField from '@/components/common/FormField.vue'
import PasswordField from '@/components/common/PasswordField.vue'
import { useSubmit } from '@/composables/useSubmit'
import {
  addFaculty,
  editFaculty,
  getFacultyList,
  resetFacultyPassword,
} from '@/services/facultyService'
import { getErrorMessage } from '@/utils/errors'

const FACULTY_ID_PATTERN = /^[a-zA-Z0-9_.-]{3,50}$/
const PAGE_SIZE = 20

const items = ref([])
const total = ref(0)
const page = ref(1)
const search = ref('')
const loading = ref(true)
const loadError = ref('')

const showForm = ref(false)
const editingUser = ref(null)
const form = reactive({ facultyId: '', fullName: '' })
const fieldErrors = reactive({ facultyId: '', fullName: '' })

const temporarySecret = ref(null)
const copied = ref(false)
const pendingConfirm = ref(null)
const confirmError = ref('')

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

async function loadFaculty() {
  loading.value = true
  loadError.value = ''
  try {
    const result = await getFacultyList({
      search: search.value,
      page: page.value,
      pageSize: PAGE_SIZE,
    })
    items.value = result.items
    total.value = result.total
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingUser.value = null
  form.facultyId = ''
  form.fullName = ''
  fieldErrors.facultyId = ''
  fieldErrors.fullName = ''
  showForm.value = true
}

function openEdit(faculty) {
  editingUser.value = faculty
  form.facultyId = faculty.facultyId
  form.fullName = faculty.fullName
  fieldErrors.facultyId = ''
  fieldErrors.fullName = ''
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editingUser.value = null
}

function validateForm() {
  const cleanId = form.facultyId.trim()
  const cleanName = form.fullName.trim()
  fieldErrors.facultyId =
    editingUser.value || FACULTY_ID_PATTERN.test(cleanId)
      ? ''
      : 'Use 3 to 50 characters: letters, numbers, dot, dash or underscore.'
  fieldErrors.fullName = cleanName ? '' : 'Enter the full name.'
  return !fieldErrors.facultyId && !fieldErrors.fullName
}

const {
  submitting,
  errorMessage: formError,
  submit: saveFaculty,
} = useSubmit(async () => {
  if (editingUser.value) {
    await editFaculty(editingUser.value.id, { fullName: form.fullName })
  } else {
    const created = await addFaculty({ facultyId: form.facultyId, fullName: form.fullName })
    temporarySecret.value = {
      facultyId: created.faculty.facultyId,
      password: created.temporaryPassword,
    }
    copied.value = false
  }
  closeForm()
  await loadFaculty()
})

function handleSave() {
  if (submitting.value || !validateForm()) return
  saveFaculty()
}

function askToggleActive(faculty) {
  confirmError.value = ''
  pendingConfirm.value = {
    type: 'toggle',
    faculty,
    title: faculty.isActive ? 'Deactivate faculty account' : 'Activate faculty account',
    message: faculty.isActive
      ? `Deactivate ${faculty.fullName} (${faculty.facultyId})? They will no longer be able to sign in.`
      : `Activate ${faculty.fullName} (${faculty.facultyId})?`,
    confirmLabel: faculty.isActive ? 'Deactivate' : 'Activate',
  }
}

function askResetPassword(faculty) {
  confirmError.value = ''
  pendingConfirm.value = {
    type: 'reset',
    faculty,
    title: 'Reset faculty password',
    message: `Generate a new temporary password for ${faculty.fullName} (${faculty.facultyId})? Their current sessions will end.`,
    confirmLabel: 'Reset password',
  }
}

const { submitting: confirming, submit: runConfirm } = useSubmit(async () => {
  const action = pendingConfirm.value
  if (!action) return
  confirmError.value = ''
  try {
    if (action.type === 'toggle') {
      await editFaculty(action.faculty.id, { isActive: !action.faculty.isActive })
    } else {
      const result = await resetFacultyPassword(action.faculty.id)
      temporarySecret.value = {
        facultyId: result.faculty.facultyId,
        password: result.temporaryPassword,
      }
      copied.value = false
    }
    pendingConfirm.value = null
    await loadFaculty()
  } catch (error) {
    confirmError.value = getErrorMessage(error)
  }
})

async function copyPassword() {
  if (!temporarySecret.value) return
  try {
    await navigator.clipboard.writeText(temporarySecret.value.password)
    copied.value = true
  } catch {
    copied.value = false
  }
}

function handleSearch() {
  page.value = 1
  loadFaculty()
}

function goToPage(nextPage) {
  page.value = nextPage
  loadFaculty()
}

onMounted(loadFaculty)
</script>

<template>
  <div class="faculty-page">
    <div class="ph">
      <p>Create and manage faculty adviser accounts.</p>
      <Button v-if="!showForm" @click="openCreate">
        <UserPlus :size="18" aria-hidden="true" />
        Create Faculty
      </Button>
    </div>

    <Card v-if="temporarySecret" title="Temporary password (shown once)" :icon="KeyRound">
      <p class="mut">
        Share this temporary password securely with
        <span class="mono">{{ temporarySecret.facultyId }}</span>. They must change it on first
        sign-in.
      </p>
      <div class="secret-row">
        <div class="secret-input">
          <PasswordField
            :model-value="temporarySecret.password"
            label="Temporary password"
            autocomplete="off"
            readonly
          />
        </div>
        <Button variant="outline" @click="copyPassword">
          <Copy :size="16" aria-hidden="true" />
          {{ copied ? 'Copied' : 'Copy' }}
        </Button>
        <Button variant="light" @click="temporarySecret = null">Dismiss</Button>
      </div>
    </Card>

    <Card
      v-if="showForm"
      :title="editingUser ? 'Edit faculty' : 'New faculty account'"
      :icon="UserPlus"
    >
      <form novalidate @submit.prevent="handleSave">
        <FormField
          v-if="!editingUser"
          v-model="form.facultyId"
          label="Faculty ID"
          hint="Unique username, 3 to 50 characters (letters, numbers, dot, dash or underscore)."
          :error="fieldErrors.facultyId"
        />
        <p v-else class="editing-id">
          Faculty ID: <span class="mono">{{ editingUser.facultyId }}</span>
        </p>

        <FormField v-model="form.fullName" label="Full name" :error="fieldErrors.fullName" />

        <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>

        <div class="row-actions">
          <Button variant="outline" :disabled="submitting" @click="closeForm">Cancel</Button>
          <Button type="submit" :loading="submitting" loading-label="Saving...">Save</Button>
        </div>
      </form>
    </Card>

    <ConfirmDialog
      v-if="pendingConfirm"
      :title="pendingConfirm.title"
      :message="pendingConfirm.message"
      :confirm-label="pendingConfirm.confirmLabel"
      :loading="confirming"
      @confirm="runConfirm"
      @cancel="pendingConfirm = null"
    />
    <p v-if="confirmError" class="form-error" role="alert">{{ confirmError }}</p>

    <Card title="Faculty accounts" :icon="GraduationCap">
      <form class="tb" @submit.prevent="handleSearch">
        <div class="sbox">
          <Search :size="18" aria-hidden="true" />
          <input
            v-model="search"
            type="search"
            class="in"
            placeholder="Search by faculty ID or name"
            aria-label="Search faculty"
          />
        </div>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      <p v-if="loading" class="mut" role="status">Loading faculty accounts...</p>
      <div v-else-if="loadError" class="row-actions">
        <p class="form-error" role="alert">{{ loadError }}</p>
        <Button variant="outline" @click="loadFaculty">Retry</Button>
      </div>
      <p v-else-if="items.length === 0" class="mut">No faculty accounts found.</p>
      <div v-else>
        <div class="tw">
          <table>
            <thead>
              <tr>
                <th>Faculty ID</th>
                <th>Full name</th>
                <th>Status</th>
                <th>Password</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td class="mono">{{ item.facultyId }}</td>
                <td>{{ item.fullName }}</td>
                <td>
                  <Chip :variant="item.isActive ? 'pass' : 'fail'">
                    {{ item.isActive ? 'Active' : 'Deactivated' }}
                  </Chip>
                </td>
                <td>
                  <Chip :variant="item.mustChangePassword ? 'review' : 'na'">
                    {{ item.mustChangePassword ? 'Must change' : 'Set' }}
                  </Chip>
                </td>
                <td>
                  <div class="row-actions">
                    <Button variant="outline" @click="openEdit(item)">Edit</Button>
                    <Button variant="outline" @click="askResetPassword(item)"
                      >Reset password</Button
                    >
                    <Button variant="light" @click="askToggleActive(item)">
                      {{ item.isActive ? 'Deactivate' : 'Activate' }}
                    </Button>
                  </div>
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
  </div>
</template>

<style scoped>
.faculty-page {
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

.secret-row {
  display: flex;
  align-items: flex-end;
  gap: var(--s3);
  margin-top: var(--s3);
  flex-wrap: wrap;
}

.secret-input {
  flex: 1;
  min-width: 220px;
}

.secret-input :deep(.fld) {
  margin-bottom: 0;
}

.editing-id {
  margin-bottom: var(--s4);
}

.tb {
  display: flex;
  gap: var(--s3);
  flex-wrap: wrap;
  margin-bottom: var(--s4);
}

.sbox {
  position: relative;
  flex: 1;
  min-width: 220px;
}

.sbox svg {
  position: absolute;
  left: var(--s3);
  top: 15px;
  color: var(--mut);
}

.sbox .in {
  width: 100%;
  height: 48px;
  padding: 0 var(--s3) 0 40px;
  border: 1px solid var(--line-input);
  border-radius: var(--radius-sm);
  font: inherit;
  color: var(--ink);
  background: var(--w);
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
  white-space: nowrap;
}

td {
  padding: var(--s3) var(--s4);
  border-bottom: 1px solid var(--line);
  vertical-align: middle;
}

.row-actions {
  display: flex;
  gap: var(--s2);
  flex-wrap: wrap;
  align-items: center;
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
