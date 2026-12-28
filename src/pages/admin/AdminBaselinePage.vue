<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { AlertTriangle, Search, ShieldCheck, SlidersHorizontal } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import FormField from '@/components/common/FormField.vue'
import { useSubmit } from '@/composables/useSubmit'
import { getBaselineControls, saveBaselineControl } from '@/services/baselineService'
import { getErrorMessage } from '@/utils/errors'

const items = ref([])
const summary = ref({ totalControls: 0, enabledControls: 0, totalEnabledWeight: 0 })
const selectedId = ref(null)

const search = ref('')
const severityFilter = ref('')
const statusFilter = ref('')
const checkedByFilter = ref('')

const loading = ref(true)
const loadError = ref('')

const draft = reactive({ severity: 'medium', isEnabled: true, reason: '' })
const reasonError = ref('')
const showConfirm = ref(false)

const selected = computed(() => items.value.find((item) => item.id === selectedId.value) || null)

const isCriticalOrHighDisable = computed(
  () => !draft.isEnabled && (draft.severity === 'critical' || draft.severity === 'high'),
)

const hasChanges = computed(() => {
  if (!selected.value) return false
  return draft.severity !== selected.value.severity || draft.isEnabled !== selected.value.isEnabled
})

function syncDraft(control) {
  if (!control) return
  draft.severity = control.severity
  draft.isEnabled = control.isEnabled
  draft.reason = ''
  reasonError.value = ''
  showConfirm.value = false
}

async function loadControls() {
  loading.value = true
  loadError.value = ''
  try {
    const result = await getBaselineControls({
      search: search.value,
      severity: severityFilter.value,
      enabled: statusFilter.value,
      checkedBy: checkedByFilter.value,
    })
    items.value = result.items
    summary.value = result.summary
    if (!items.value.some((item) => item.id === selectedId.value)) {
      selectedId.value = items.value[0]?.id ?? null
    }
    syncDraft(selected.value)
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function selectControl(control) {
  selectedId.value = control.id
  syncDraft(control)
}

function requestSave() {
  if (!selected.value || !hasChanges.value) return
  if (!draft.reason.trim()) {
    reasonError.value = 'Enter a short reason for this change.'
    return
  }
  reasonError.value = ''
  showConfirm.value = true
}

const {
  submitting,
  errorMessage: saveError,
  submit,
} = useSubmit(async () => {
  if (!selected.value) return
  await saveBaselineControl(selected.value.id, {
    severity: draft.severity,
    isEnabled: draft.isEnabled,
    reason: draft.reason,
  })
  showConfirm.value = false
  await loadControls()
})

function confirmSave() {
  if (submitting.value) return
  submit()
}

onMounted(loadControls)
</script>

<template>
  <div class="baseline-page">
    <div class="ph">
      <p>
        Configure the 17 CCS Web Baseline v1.0 controls. Changes apply to future scans only;
        controls cannot be added or deleted.
      </p>
    </div>

    <section class="stats" aria-label="Baseline summary">
      <div class="stat">
        <span class="mut">Enabled controls</span>
        <b>{{ summary.enabledControls }} / {{ summary.totalControls }}</b>
      </div>
      <div class="stat">
        <span class="mut">Total enabled weight</span>
        <b>{{ summary.totalEnabledWeight }}</b>
      </div>
    </section>

    <Card title="Baseline controls" :icon="ShieldCheck">
      <form class="tb" @submit.prevent="loadControls">
        <div class="sbox">
          <Search :size="18" aria-hidden="true" />
          <input
            v-model="search"
            type="search"
            class="in"
            placeholder="Search by ID, name, or OWASP category"
            aria-label="Search controls"
          />
        </div>
        <select
          v-model="severityFilter"
          class="in"
          aria-label="Filter by severity"
          @change="loadControls"
        >
          <option value="">All severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          v-model="statusFilter"
          class="in"
          aria-label="Filter by status"
          @change="loadControls"
        >
          <option value="">All statuses</option>
          <option value="true">Enabled</option>
          <option value="false">Disabled</option>
        </select>
        <select
          v-model="checkedByFilter"
          class="in"
          aria-label="Filter by checker"
          @change="loadControls"
        >
          <option value="">All checkers</option>
          <option value="Code">Code</option>
          <option value="URL">URL</option>
          <option value="faculty">Faculty</option>
        </select>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      <p v-if="loading" class="mut" role="status">Loading baseline controls...</p>
      <div v-else-if="loadError" class="row-actions">
        <p class="form-error" role="alert">{{ loadError }}</p>
        <Button variant="outline" @click="loadControls">Retry</Button>
      </div>
      <p v-else-if="items.length === 0" class="mut">No matching controls found.</p>
      <div v-else class="tw">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Control</th>
              <th>OWASP 2025</th>
              <th>Severity</th>
              <th>Weight</th>
              <th>Checked by</th>
              <th>URL check</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in items"
              :key="item.id"
              class="pick"
              :class="{ sel: item.id === selected?.id }"
              tabindex="0"
              @click="selectControl(item)"
              @keydown.enter="selectControl(item)"
            >
              <td class="mono">{{ item.id }}</td>
              <td>{{ item.name }}</td>
              <td>{{ item.owaspCategory }}</td>
              <td>
                <Chip :variant="item.severityVariant">{{ item.severityLabel }}</Chip>
              </td>
              <td>{{ item.weight }}</td>
              <td>{{ item.checkedBy }}</td>
              <td>{{ item.urlCheckLabel }}</td>
              <td>
                <Chip :variant="item.isEnabled ? 'pass' : 'na'">
                  {{ item.isEnabled ? 'Enabled' : 'Disabled' }}
                </Chip>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <Card v-if="selected" :title="`${selected.id}: ${selected.name}`" :icon="SlidersHorizontal">
      <dl class="kv">
        <dt>OWASP 2025</dt>
        <dd>{{ selected.owaspCategory }}</dd>
        <dt>Checked by</dt>
        <dd>{{ selected.checkedBy }}</dd>
        <dt>Input</dt>
        <dd>{{ selected.inputType }}</dd>
        <dt>Tool</dt>
        <dd>{{ selected.tools }}</dd>
        <dt>Supported languages</dt>
        <dd>{{ selected.supportedLanguages }}</dd>
        <dt>Pass / Partial / Fail rule</dt>
        <dd>{{ selected.passPartialFailRule }}</dd>
        <dt>Faculty must confirm</dt>
        <dd>{{ selected.facultyConfirmRequired }}</dd>
        <dt>Scanner rules</dt>
        <dd class="mono">{{ selected.scannerRules }}</dd>
        <dt>URL check</dt>
        <dd>
          {{ selected.urlCheckLabel }}
          <span v-if="selected.urlRuleIds" class="mono mut">({{ selected.urlRuleIds }})</span>
        </dd>
        <dt>Description</dt>
        <dd>{{ selected.description }}</dd>
        <dt>Last updated</dt>
        <dd>{{ selected.updatedByName }} ({{ selected.updatedAt }})</dd>
      </dl>

      <form class="edit-box" novalidate @submit.prevent="requestSave">
        <div class="edit-grid">
          <div class="fld">
            <label for="control-severity">Severity (weight)</label>
            <select id="control-severity" v-model="draft.severity" class="in">
              <option value="critical">Critical (10)</option>
              <option value="high">High (7)</option>
              <option value="medium">Medium (4)</option>
              <option value="low">Low (1)</option>
            </select>
          </div>

          <label class="chk">
            <input v-model="draft.isEnabled" type="checkbox" />
            <span>Control enabled for future scans</span>
          </label>
        </div>

        <p v-if="isCriticalOrHighDisable" class="warn-banner" role="status">
          <AlertTriangle :size="18" aria-hidden="true" />
          Warning: disabling a Critical or High control reduces baseline coverage for future scans.
        </p>

        <FormField
          v-model="draft.reason"
          label="Reason for change"
          hint="Required for the audit log."
          :maxlength="500"
          :error="reasonError"
        />

        <p v-if="saveError" class="form-error" role="alert">{{ saveError }}</p>

        <ConfirmDialog
          v-if="showConfirm"
          title="Confirm baseline change"
          :message="`Update ${selected.id} (${selected.name})? Reason: ${draft.reason.trim()}`"
          confirm-label="Confirm change"
          :loading="submitting"
          @confirm="confirmSave"
          @cancel="showConfirm = false"
        />

        <div v-else class="row-actions">
          <Button type="submit" :disabled="!hasChanges">Save changes</Button>
        </div>
      </form>
    </Card>
  </div>
</template>

<style scoped>
.baseline-page {
  display: grid;
  gap: var(--s5);
}

.ph p {
  color: var(--mut);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--s4);
}

.stat {
  background: var(--w);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: var(--s5);
}

.stat b {
  display: block;
  font-size: 28px;
  line-height: 40px;
  font-weight: 600;
  margin-top: var(--s1);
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

.in {
  height: 48px;
  padding: 0 var(--s3);
  border: 1px solid var(--line-input);
  border-radius: var(--radius-sm);
  font: inherit;
  color: var(--ink);
  background: var(--w);
}

.sbox .in {
  width: 100%;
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

tr.pick {
  cursor: pointer;
}

tr.pick:hover td,
tr.sel td {
  background: var(--mint);
}

.kv {
  display: grid;
  grid-template-columns: 140px 1fr;
  gap: var(--s2) var(--s4);
  margin-bottom: var(--s5);
}

.kv dt {
  color: var(--mut);
}

.kv dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.edit-box {
  padding-top: var(--s4);
  border-top: 1px solid var(--line);
}

.edit-grid {
  display: flex;
  gap: var(--s5);
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: var(--s4);
}

.fld {
  display: grid;
  gap: var(--s1);
}

.fld label {
  font-weight: 500;
}

.chk {
  display: flex;
  gap: var(--s2);
  align-items: center;
  cursor: pointer;
}

.chk input {
  width: 20px;
  height: 20px;
  accent-color: var(--g7);
}

.warn-banner {
  display: flex;
  align-items: center;
  gap: var(--s2);
  margin-bottom: var(--s4);
  padding: var(--s3) var(--s4);
  background: var(--chip-review-bg);
  color: var(--chip-review-text);
  border-radius: var(--radius-sm);
}

.row-actions {
  display: flex;
  gap: var(--s2);
  flex-wrap: wrap;
  align-items: center;
}
</style>
