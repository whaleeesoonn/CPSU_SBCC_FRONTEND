<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { BookOpen, Search } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'
import { getActiveFacultyOptions } from '@/services/groupService'
import { getAdminTitles, updateGroupAdviser } from '@/services/titleService'
import { getErrorMessage } from '@/utils/errors'

const PAGE_SIZE = 20

const items = ref([])
const total = ref(0)
const page = ref(1)
const search = ref('')
const statusFilter = ref('')
const adviserFilter = ref('')
const adviserOptions = ref([])

const loading = ref(true)
const loadError = ref('')
const actionError = ref('')
const savingGroupId = ref(null)
const draftAdvisers = reactive({})

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

async function loadData() {
  loading.value = true
  loadError.value = ''
  try {
    const [result, faculty] = await Promise.all([
      getAdminTitles({
        search: search.value,
        status: statusFilter.value,
        adviserId: adviserFilter.value,
        page: page.value,
        pageSize: PAGE_SIZE,
      }),
      getActiveFacultyOptions(),
    ])
    items.value = result.items
    total.value = result.total
    adviserOptions.value = faculty
    for (const item of result.items) {
      draftAdvisers[item.groupId] = item.adviserId
    }
  } catch (error) {
    loadError.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

async function saveAdviser(item) {
  if (savingGroupId.value !== null) return
  savingGroupId.value = item.groupId
  actionError.value = ''
  try {
    await updateGroupAdviser(item.groupId, draftAdvisers[item.groupId])
    await loadData()
  } catch (error) {
    actionError.value = getErrorMessage(error)
  } finally {
    savingGroupId.value = null
  }
}

function handleFilter() {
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
  <div class="titles-page">
    <div class="ph">
      <p>
        View all registered capstone titles and reassign advisers. Only faculty advisers approve or
        return titles.
      </p>
    </div>

    <Card title="Capstone titles" :icon="BookOpen">
      <form class="tb" @submit.prevent="handleFilter">
        <div class="sbox">
          <Search :size="18" aria-hidden="true" />
          <input
            v-model="search"
            type="search"
            class="in"
            placeholder="Search by title, Group ID, or group name"
            aria-label="Search titles"
          />
        </div>
        <select
          v-model="statusFilter"
          class="in"
          aria-label="Filter by status"
          @change="handleFilter"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="returned">Returned</option>
        </select>
        <select
          v-model="adviserFilter"
          class="in"
          aria-label="Filter by adviser"
          @change="handleFilter"
        >
          <option value="">All advisers</option>
          <option v-for="option in adviserOptions" :key="option.id" :value="String(option.id)">
            {{ option.label }}
          </option>
        </select>
        <Button type="submit" variant="outline">Search</Button>
      </form>

      <p v-if="actionError" class="form-error" role="alert">{{ actionError }}</p>

      <p v-if="loading" class="mut" role="status">Loading titles...</p>
      <div v-else-if="loadError" class="row-actions">
        <p class="form-error" role="alert">{{ loadError }}</p>
        <Button variant="outline" @click="loadData">Retry</Button>
      </div>
      <p v-else-if="items.length === 0" class="mut">No capstone titles found.</p>
      <div v-else>
        <div class="tw">
          <table>
            <thead>
              <tr>
                <th>Group</th>
                <th>Title</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Adviser assignment</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td>
                  <b>{{ item.groupName }}</b>
                  <div class="mono mut">{{ item.groupCode }}</div>
                </td>
                <td>{{ item.title }}</td>
                <td>
                  <Chip :variant="item.statusMeta.variant">{{ item.statusMeta.label }}</Chip>
                </td>
                <td>{{ item.submittedAt }}</td>
                <td>
                  <div class="row-actions">
                    <select
                      v-model="draftAdvisers[item.groupId]"
                      class="in adviser-select"
                      :aria-label="`Adviser for ${item.groupName}`"
                    >
                      <option value="">Unassigned</option>
                      <option
                        v-for="option in adviserOptions"
                        :key="option.id"
                        :value="String(option.id)"
                      >
                        {{ option.label }}
                      </option>
                    </select>
                    <Button
                      variant="outline"
                      :loading="savingGroupId === item.groupId"
                      loading-label="Saving..."
                      @click="saveAdviser(item)"
                    >
                      Save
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
.titles-page {
  display: grid;
  gap: var(--s5);
}

.ph p {
  color: var(--mut);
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

.adviser-select {
  min-width: 180px;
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
