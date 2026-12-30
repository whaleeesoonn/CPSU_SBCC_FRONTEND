<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { AlertTriangle, CheckCircle2, Circle, LoaderCircle } from '@lucide/vue'

import Button from '@/components/common/Button.vue'
import Card from '@/components/common/Card.vue'
import Chip from '@/components/common/Chip.vue'

const URL_STAGES = [
  { name: 'Queued', minProgress: 0 },
  { name: 'Checking verification', minProgress: 5 },
  { name: 'TLS and header checks', minProgress: 15 },
  { name: 'ZAP scan', minProgress: 30 },
  { name: 'Mapping results to the baseline', minProgress: 85 },
  { name: 'Calculating score', minProgress: 95 },
  { name: 'Completed', minProgress: 100 },
]

const ZIP_STAGES = [
  { name: 'Queued', minProgress: 0 },
  { name: 'Checking workspace', minProgress: 5 },
  { name: 'Running Gitleaks', minProgress: 15 },
  { name: 'Checking lockfiles', minProgress: 30 },
  { name: 'Running OSV-Scanner', minProgress: 45 },
  { name: 'Running Semgrep', minProgress: 65 },
  { name: 'Mapping results to the baseline', minProgress: 85 },
  { name: 'Calculating score', minProgress: 95 },
  { name: 'Completed', minProgress: 100 },
]

const ZIP_STAGE_NAMES = new Set([
  'Checking workspace',
  'Running Gitleaks',
  'Checking lockfiles',
  'Running OSV-Scanner',
  'Running Semgrep',
])

const props = defineProps({
  progress: { type: Number, default: 0 },
  currentStage: { type: String, default: 'Queued' },
  status: { type: String, default: 'queued' },
  startedAt: { type: String, default: null },
  errorMessage: { type: String, default: '' },
  targetUrl: { type: String, default: '' },
  retrying: { type: Boolean, default: false },
})

defineEmits(['retry'])

const nowMs = ref(Date.now())
let elapsedTimer = null

const isActive = computed(() => props.status === 'queued' || props.status === 'running')
const isError = computed(() => props.status === 'error')
const isZipScan = computed(() => !props.targetUrl || ZIP_STAGE_NAMES.has(props.currentStage))
const activeStageList = computed(() => (isZipScan.value ? ZIP_STAGES : URL_STAGES))

const stageItems = computed(() => {
  const list = activeStageList.value
  const currentIndex = list.findIndex((s) => s.name === props.currentStage)
  return list.map((stage, index) => {
    let state = 'waiting'
    if (props.status === 'completed') {
      state = 'done'
    } else if (index < currentIndex) {
      state = 'done'
    } else if (index === currentIndex) {
      state = isError.value ? 'error' : 'running'
    }
    return { ...stage, state }
  })
})

const elapsedText = computed(() => {
  if (!props.startedAt) return '0:00'
  const start = new Date(props.startedAt).getTime()
  if (Number.isNaN(start)) return '0:00'
  const totalSeconds = Math.max(0, Math.floor((nowMs.value - start) / 1000))
  const mins = Math.floor(totalSeconds / 60)
  const secs = String(totalSeconds % 60).padStart(2, '0')
  return `${mins}:${secs}`
})

function syncTimer() {
  if (isActive.value && !elapsedTimer) {
    nowMs.value = Date.now()
    elapsedTimer = setInterval(() => {
      nowMs.value = Date.now()
    }, 1000)
  } else if (!isActive.value && elapsedTimer) {
    clearInterval(elapsedTimer)
    elapsedTimer = null
  }
}

watch(isActive, syncTimer)
onMounted(syncTimer)
onUnmounted(() => {
  if (elapsedTimer) clearInterval(elapsedTimer)
})
</script>

<template>
  <Card
    :title="isError ? 'Scan Error' : isZipScan ? 'ZIP code scan progress' : 'URL scan progress'"
    :icon="isError ? AlertTriangle : LoaderCircle"
  >
    <div class="progress-head">
      <div>
        <span class="pct">{{ progress }}%</span>
        <span class="stage-live" aria-live="polite">{{ currentStage }}</span>
      </div>
      <div class="meta">
        <Chip :variant="isError ? 'fail' : 'running'">
          {{ isError ? 'Scan Error' : status === 'queued' ? 'Queued' : 'Running' }}
        </Chip>
        <span class="mut mono">Elapsed: {{ elapsedText }}</span>
      </div>
    </div>

    <div
      class="bar-track"
      role="progressbar"
      :aria-label="isZipScan ? 'ZIP code scan progress' : 'URL scan progress'"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="progress"
    >
      <div
        class="bar-fill"
        :class="{ animated: isActive, errored: isError }"
        :style="{ width: `${progress}%` }"
      ></div>
    </div>

    <p v-if="targetUrl" class="mut target-note">
      Target: <span class="mono">{{ targetUrl }}</span>
    </p>

    <ol class="stages">
      <li v-for="item in stageItems" :key="item.name" :class="item.state">
        <AlertTriangle v-if="item.state === 'error'" :size="16" aria-hidden="true" />
        <CheckCircle2 v-else-if="item.state === 'done'" :size="16" aria-hidden="true" />
        <LoaderCircle
          v-else-if="item.state === 'running'"
          class="sp"
          :size="16"
          aria-hidden="true"
        />
        <Circle v-else :size="16" aria-hidden="true" />
        <span>{{ item.name }}</span>
      </li>
    </ol>

    <div v-if="isError" class="error-footer">
      <p class="form-error" role="alert">
        {{ errorMessage || `Failed during ${currentStage}.` }}
      </p>
      <Button :loading="retrying" loading-label="Retrying..." @click="$emit('retry')">
        Retry Scan
      </Button>
    </div>
  </Card>
</template>

<style scoped>
.progress-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--s3);
  flex-wrap: wrap;
  margin-bottom: var(--s3);
}

.pct {
  font-size: 32px;
  line-height: 40px;
  font-weight: 600;
  color: var(--ink);
  margin-right: var(--s3);
}

.stage-live {
  font-weight: 500;
  color: var(--g7);
}

.meta {
  display: flex;
  align-items: center;
  gap: var(--s3);
  flex-wrap: wrap;
}

.bar-track {
  height: 12px;
  background: var(--mint);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  overflow: hidden;
  margin-bottom: var(--s3);
}

.bar-fill {
  height: 100%;
  background: var(--g7);
  transition: width 0.3s ease;
}

.bar-fill.animated {
  background: linear-gradient(90deg, var(--g7) 0%, var(--g6) 50%, var(--g7) 100%);
  background-size: 200% 100%;
  animation: pulse-bar 1.8s linear infinite;
}

.bar-fill.errored {
  background: var(--error);
  animation: none;
}

@keyframes pulse-bar {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}

.sp {
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .bar-fill.animated {
    animation: none;
  }
  .sp {
    animation-duration: 2.4s;
  }
}

.target-note {
  margin-bottom: var(--s4);
  overflow-wrap: anywhere;
}

.stages {
  list-style: none;
  padding: 0;
  display: grid;
  gap: var(--s2);
}

.stages li {
  display: flex;
  align-items: center;
  gap: var(--s2);
  color: var(--mut);
}

.stages li.done {
  color: var(--g7);
}

.stages li.running {
  color: var(--ink);
  font-weight: 500;
}

.stages li.error {
  color: var(--error);
  font-weight: 500;
}

.error-footer {
  margin-top: var(--s4);
  padding-top: var(--s4);
  border-top: 1px solid var(--line);
}
</style>
