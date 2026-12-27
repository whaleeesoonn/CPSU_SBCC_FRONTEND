<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Copy, KeyRound, Search, Users } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import FormField from '@/components/common/FormField.vue'
import PasswordField from '@/components/common/PasswordField.vue'
import { useSubmit } from '@/composables/useSubmit'
import {
  addGroup,
  editGroup,
  getActiveFacultyOptions,
  getGroupList,
  resetGroupPassword,
} from '@/services/groupService'
import { getErrorMessage } from '@/utils/errors'

const GROUP_ID_PATTERN = /^[a-zA-Z0-9_.-]{3,50}$/
const PAGE_SIZE = 20

const items = ref([])
const total = ref(0)
const page = ref(1)
const search = ref('')
const loading = ref(true)
const loadError = ref('')
const adviserOptions = ref([])

const showForm = ref(false)
const editingGroup = ref(null)

function emptyMembers() {
  return [
    { fullName: '', studentNumber: '' },
    { fullName: '', studentNumber: '' },
    { fullName: '', studentNumber: '' },
  ]
}

const form = reactive({
  groupId: '',
  groupName: '',
  adviserId: '',
  members: emptyMembers(),
})

const fieldErrors = reactive({
  groupId: '',
  groupName: '',
  members: '',
})

const temporarySecret = ref(null)
const copied = ref(false)
const pendingConfirm = ref(null)
const confirmError = ref('')

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

async function loadData() {
  loading.value = true
  loadError.value = ''
  try {
    const [result, faculty] = await Promise.all([
      getGroupList({ search: search.value, page: page.value, pageSize: PAGE_SIZE }),
      getActiveFacultyOptions(),
    ])
    items.value = result.items
    total.value = result.total
    adviserOptions.value = faculty
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingGroup.value = null
  form.groupId = ''
  form.groupName = ''
  form.adviserId = ''
  form.members = emptyMembers()
  fieldErrors.groupId = ''
  fieldErrors.groupName = ''
  fieldErrors.members = ''
  showForm.value = true
}

function openEdit(group) {
  editingGroup.value = group
  form.groupId = group.groupId
  form.groupName = group.groupName
  form.adviserId = group.adviserId ? String(group.adviserId) : ''
  form.members = group.members.map((m) => ({
    fullName: m.fullName,
    studentNumber: m.studentNumber,
  }))
  while (form.members.length < 3) form.members.push({ fullName: '', studentNumber: '' })
  fieldErrors.groupId = ''
  fieldErrors.groupName = ''
  fieldErrors.members = ''
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editingGroup.value = null
}

function validateForm() {
  fieldErrors.groupId =
    editingGroup.value || GROUP_ID_PATTERN.test(form.groupId.trim())
      ? ''
      : 'Use 3 to 50 characters: letters, numbers, dot, dash or underscore.'
  fieldErrors.groupName = form.groupName.trim() ? '' : 'Enter the group name.'

  const numbers = form.members.map((m) => m.studentNumber.trim().toLowerCase())
  const allFilled = form.members.every((m) => m.fullName.trim() && m.studentNumber.trim())
  if (!allFilled) {
    fieldErrors.members = 'Enter full name and student number for all 3 members.'
  } else if (new Set(numbers).size !== 3) {
    fieldErrors.members = 'Each of the 3 members must have a unique student number.'
  } else {
    fieldErrors.members = ''
  }

  return !fieldErrors.groupId && !fieldErrors.groupName && !fieldErrors.members
}

const {
  submitting,
  errorMessage: formError,
  submit: saveGroup,
} = useSubmit(async () => {
  const adviserId = form.adviserId ? Number(form.adviserId) : null
  if (editingGroup.value) {
    await editGroup(editingGroup.value.id, {
      groupName: form.groupName,
      adviserId,
      clearAdviser: !adviserId,
      members: form.members,
    })
  } else {
    const created = await addGroup({
      groupId: form.groupId,
      groupName: form.groupName,
      adviserId,
      members: form.members,
    })
    temporarySecret.value = {
      groupId: created.group.groupId,
      password: created.temporaryPassword,
    }
    copied.value = false
  }
  closeForm()
  await loadData()
})

function handleSave() {
  if (submitting.value || !validateForm()) return
  saveGroup()
}

function askToggleActive(group) {
  confirmError.value = ''
  pendingConfirm.value = {
    type: 'toggle',
    group,
    title: group.isActive ? 'Deactivate student group' : 'Activate student group',
    message: group.isActive
      ? `Deactivate ${group.groupName} (${group.groupId})? Members will no longer be able to sign in.`
      : `Activate ${group.groupName} (${group.groupId})?`,
    confirmLabel: group.isActive ? 'Deactivate' : 'Activate',
  }
}

function askResetPassword(group) {
  confirmError.value = ''
  pendingConfirm.value = {
    type: 'reset',
    group,
    title: 'Reset group password',
    message: `Generate a new temporary password for ${group.groupName} (${group.groupId})? Current sessions will end.`,
    confirmLabel: 'Reset password',
  }
}

const { submitting: confirming, submit: runConfirm } = useSubmit(async () => {
  const action = pendingConfirm.value
  if (!action) return
  confirmError.value = ''
  try {
    if (action.type === 'toggle') {
      await editGroup(action.group.id, { isActive: !action.group.isActive })
    } else {
      const result = await resetGroupPassword(action.group.id)
      temporarySecret.value = {
        groupId: result.group.groupId,
        password: result.temporaryPassword,
      }
      copied.value = false
    }
    pendingConfirm.value = null
    await loadData()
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
  loadData()
}

function goToPage(nextPage) {
  page.value = nextPage
  loadData()
}

onMounted(loadData)
</script>

<template>
  <div class="groups-page">
    <div class="ph">
      <p>
        Create capstone group accounts, manage their three members, and assign faculty advisers.
      </p>
      <Button v-if="!showForm" @click="openCreate">
        <Users :size="18" aria-hidden="true" />
        Create Student Group
      </Button>
    </div>

    <Card v-if="temporarySecret" title="Temporary password (shown once)" :icon="KeyRound">
      <p class="mut">
        Share this temporary password securely with
        <span class="mono">{{ temporarySecret.groupId }}</span>. They must change it on first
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
      :title="editingGroup ? 'Edit student group' : 'New student group'"
      :icon="Users"
    >
      <form novalidate @submit.prevent="handleSave">
        <FormField
          v-if="!editingGroup"
          v-model="form.groupId"
          label="Capstone Group ID"
          hint="Unique login ID, 3 to 50 characters (letters, numbers, dot, dash or underscore)."
          :error="fieldErrors.groupId"
        />
        <p v-else class="editing-id">
          Capstone Group ID: <span class="mono">{{ editingGroup.groupId }}</span>
        </p>

        <FormField v-model="form.groupName" label="Group name" :error="fieldErrors.groupName" />

        <div class="fld">
          <label for="adviser-select">Faculty adviser</label>
          <select id="adviser-select" v-model="form.adviserId" class="in">
            <option value="">Unassigned</option>
            <option v-for="option in adviserOptions" :key="option.id" :value="String(option.id)">
              {{ option.label }}
            </option>
          </select>
        </div>

        <fieldset class="members-box">
          <legend>Group members (exactly 3)</legend>
          <div v-for="(member, index) in form.members" :key="index" class="member-row">
            <FormField v-model="member.fullName" :label="`Member ${index + 1} full name`" />
            <FormField
              v-model="member.studentNumber"
              :label="`Member ${index + 1} student number`"
            />
          </div>
          <p v-if="fieldErrors.members" class="form-error" role="alert">
            {{ fieldErrors.members }}
          </p>
        </fieldset>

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

    <Card title="Student groups" :icon="Users">
      <form class="tb" @submit.prevent="handleSearch">
        <div class="sbox">
          <Search :size="18" aria-hidden="true" />
          <input
            v-model="search"
            type="search"
            class="in"
            placeholder="Search by Group ID, name, or student number"
            aria-label="Search student groups"
          />
        </div>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      <p v-if="loading" class="mut" role="status">Loading student groups...</p>
      <div v-else-if="loadError" class="row-actions">
        <p class="form-error" role="alert">{{ loadError }}</p>
        <Button variant="outline" @click="loadData">Retry</Button>
      </div>
      <p v-else-if="items.length === 0" class="mut">No student groups found.</p>
      <div v-else>
        <div class="tw">
          <table>
            <thead>
              <tr>
                <th>Group ID</th>
                <th>Group name</th>
                <th>Members</th>
                <th>Adviser</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td class="mono">{{ item.groupId }}</td>
                <td>{{ item.groupName }}</td>
                <td>
                  <ul class="member-list">
                    <li v-for="m in item.members" :key="m.id">
                      {{ m.fullName }} <span class="mut mono">({{ m.studentNumber }})</span>
                    </li>
                  </ul>
                </td>
                <td>{{ item.adviserName }}</td>
                <td>
                  <Chip :variant="item.isActive ? 'pass' : 'fail'">
                    {{ item.isActive ? 'Active' : 'Deactivated' }}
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
.groups-page {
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
  height: 48px;
  padding: 0 var(--s3);
  border: 1px solid var(--line-input);
  border-radius: var(--radius-sm);
  font: inherit;
  color: var(--ink);
  background: var(--w);
}

.members-box {
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: var(--s4);
  margin-bottom: var(--s4);
}

.members-box legend {
  font-weight: 500;
  padding: 0 var(--s2);
}

.member-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--s4);
}

@media (max-width: 720px) {
  .member-row {
    grid-template-columns: 1fr;
  }
}

.member-list {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--s1);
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
  padding-left: 40px;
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
