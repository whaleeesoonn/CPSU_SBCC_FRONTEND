<script setup>
import { computed, onMounted, ref } from 'vue'
import { AlertTriangle, BookCheck, FileText } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import { useSubmit } from '@/composables/useSubmit'
import { approveTitle, getFacultyTitles, returnTitle } from '@/services/titleService'
import { getErrorMessage } from '@/utils/errors'

const MAX_REMARKS_LENGTH = 1000

const items = ref([])
const selectedId = ref(null)
const statusFilter = ref('')
const loading = ref(true)
const loadError = ref('')

const remarks = ref('')
const remarksError = ref('')

const selected = computed(() => items.value.find((item) => item.id === selectedId.value) || null)

async function loadTitles() {
  loading.value = true
  loadError.value = ''
  try {
    items.value = await getFacultyTitles(statusFilter.value)
    if (!items.value.some((item) => item.id === selectedId.value)) {
      selectedId.value = items.value[0]?.id ?? null
    }
    remarks.value = ''
    remarksError.value = ''
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function selectItem(item) {
  selectedId.value = item.id
  remarks.value = ''
  remarksError.value = ''
}

function replaceUpdatedItem(updated) {
  const index = items.value.findIndex((item) => item.id === updated.id)
  if (index !== -1) items.value[index] = updated
  remarks.value = ''
  remarksError.value = ''
}

const {
  submitting: approving,
  errorMessage: actionError,
  submit: runApprove,
} = useSubmit(async () => {
  if (!selected.value) return
  const updated = await approveTitle(selected.value.id, remarks.value)
  replaceUpdatedItem(updated)
})

const { submitting: returning, submit: runReturn } = useSubmit(async () => {
  if (!selected.value) return
  const updated = await returnTitle(selected.value.id, remarks.value)
  replaceUpdatedItem(updated)
})

function handleApprove() {
  if (approving.value || returning.value || !selected.value) return
  remarksError.value = ''
  runApprove()
}

function handleReturn() {
  if (approving.value || returning.value || !selected.value) return
  const clean = remarks.value.trim()
  if (!clean) {
    remarksError.value = 'Remarks are required when returning a title.'
    return
  }
  if (clean.length > MAX_REMARKS_LENGTH) {
    remarksError.value = `Remarks must be at most ${MAX_REMARKS_LENGTH} characters.`
    return
  }
  remarksError.value = ''
  runReturn()
}

onMounted(loadTitles)
</script>

<template>
  <div class="approvals-page">
    <div class="ph">
      <p>Review capstone titles submitted by your assigned student groups.</p>
      <div class="filter-box">
        <label for="status-filter">Status</label>
        <select id="status-filter" v-model="statusFilter" class="in" @change="loadTitles">
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="returned">Returned</option>
        </select>
      </div>
    </div>

    <Card title="Advisee titles" :icon="BookCheck">
      <p v-if="loading" class="mut" role="status">Loading advisee titles...</p>
      <div v-else-if="loadError" class="row-actions">
        <p class="form-error" role="alert">{{ loadError }}</p>
        <Button variant="outline" @click="loadTitles">Retry</Button>
      </div>
      <p v-else-if="items.length === 0" class="mut">No advisee titles found.</p>
      <div v-else class="tw">
        <table>
          <thead>
            <tr>
              <th>Group</th>
              <th>Title</th>
              <th>Status</th>
              <th>Submitted</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in items"
              :key="item.id"
              class="pick"
              :class="{ sel: item.id === selected?.id }"
              tabindex="0"
              @click="selectItem(item)"
              @keydown.enter="selectItem(item)"
            >
              <td>
                <b>{{ item.groupName }}</b>
                <div class="mono mut">{{ item.groupId }}</div>
              </td>
              <td>{{ item.title }}</td>
              <td>
                <Chip :variant="item.statusMeta.variant">{{ item.statusMeta.label }}</Chip>
              </td>
              <td>{{ item.submittedAt }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <Card v-if="selected" title="Title details" :icon="FileText">
      <dl class="kv">
        <dt>Capstone title</dt>
        <dd>
          <b>{{ selected.title }}</b>
        </dd>
        <dt>Short description</dt>
        <dd>{{ selected.description }}</dd>
        <dt>Group</dt>
        <dd>
          {{ selected.groupName }} (<span class="mono">{{ selected.groupId }}</span
          >)
        </dd>
        <dt>Members</dt>
        <dd>
          <ul class="member-list">
            <li v-for="m in selected.members" :key="m.studentNumber">
              {{ m.fullName }} <span class="mono mut">({{ m.studentNumber }})</span>
            </li>
          </ul>
        </dd>
        <dt>Submitted by</dt>
        <dd>{{ selected.submittedByName || 'Group member' }} on {{ selected.submittedAt }}</dd>
        <dt>Status</dt>
        <dd>
          <Chip :variant="selected.statusMeta.variant">{{ selected.statusMeta.label }}</Chip>
        </dd>
        <template v-if="selected.facultyRemarks">
          <dt>Remarks</dt>
          <dd>{{ selected.facultyRemarks }}</dd>
        </template>
      </dl>

      <p v-if="selected.similarityWarning" class="similarity-warn" role="status">
        <AlertTriangle :size="18" aria-hidden="true" />
        {{ selected.similarityWarning }}
      </p>

      <div v-if="selected.status === 'pending'" class="decision-box">
        <div class="fld">
          <label for="faculty-remarks">Remarks (required when returning)</label>
          <textarea
            id="faculty-remarks"
            v-model="remarks"
            class="in textarea"
            :maxlength="MAX_REMARKS_LENGTH"
            :aria-invalid="remarksError ? 'true' : 'false'"
          ></textarea>
          <p v-if="remarksError" class="err" role="alert">{{ remarksError }}</p>
        </div>

        <p v-if="actionError" class="form-error" role="alert">{{ actionError }}</p>

        <div class="row-actions">
          <Button
            variant="outline"
            :loading="returning"
            loading-label="Returning..."
            :disabled="approving"
            @click="handleReturn"
          >
            Return with remarks
          </Button>
          <Button
            :loading="approving"
            loading-label="Approving..."
            :disabled="returning"
            @click="handleApprove"
          >
            Approve title
          </Button>
        </div>
      </div>
    </Card>
  </div>
</template>

<style scoped>
.approvals-page {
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

.filter-box {
  display: flex;
  align-items: center;
  gap: var(--s2);
}

.in {
  height: 48px;
  padding: 0 var(--s3);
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

tr.pick {
  cursor: pointer;
}

tr.pick:hover td,
tr.sel td {
  background: var(--mint);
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

.member-list {
  list-style: none;
  padding: 0;
}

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

.decision-box {
  margin-top: var(--s5);
  padding-top: var(--s4);
  border-top: 1px solid var(--line);
}

.fld {
  display: grid;
  gap: var(--s1);
  margin-bottom: var(--s4);
}

.fld label {
  font-weight: 500;
}

.textarea {
  width: 100%;
  height: 96px;
  padding: var(--s3);
  resize: vertical;
}

.in[aria-invalid='true'] {
  border-color: var(--error);
}

.err {
  color: var(--error);
  font-size: 13px;
}

.row-actions {
  display: flex;
  gap: var(--s3);
  flex-wrap: wrap;
  align-items: center;
}
</style>
