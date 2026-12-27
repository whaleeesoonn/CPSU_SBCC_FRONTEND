<script setup>
import { computed, ref, useId } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'

const model = defineModel({ type: String, default: '' })

const props = defineProps({
  label: { type: String, required: true },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  autocomplete: { type: String, default: 'current-password' },
  readonly: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
})

const visible = ref(false)
const inputId = useId()
const hintId = `${inputId}-hint`
const errorId = `${inputId}-error`

const describedBy = computed(() => {
  const ids = []
  if (props.hint) ids.push(hintId)
  if (props.error) ids.push(errorId)
  return ids.join(' ') || undefined
})

function toggleVisibility() {
  visible.value = !visible.value
}

function hide() {
  visible.value = false
}

defineExpose({ hide })
</script>

<template>
  <div class="fld">
    <label :for="inputId">{{ label }}</label>
    <div class="in-wrap">
      <input
        :id="inputId"
        v-model="model"
        class="in"
        :class="{ mono: readonly }"
        :type="visible ? 'text' : 'password'"
        :autocomplete="autocomplete"
        :readonly="readonly"
        :required="required"
        :aria-invalid="error ? 'true' : 'false'"
        :aria-describedby="describedBy"
      />
      <button
        type="button"
        class="eye-btn"
        :aria-label="visible ? 'Hide password' : 'Show password'"
        :aria-pressed="visible"
        @click="toggleVisibility"
      >
        <EyeOff v-if="visible" :size="18" aria-hidden="true" />
        <Eye v-else :size="18" aria-hidden="true" />
      </button>
    </div>
    <p v-if="hint" :id="hintId" class="hint">{{ hint }}</p>
    <p v-if="error" :id="errorId" class="err" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.fld {
  display: grid;
  gap: var(--s1);
  margin-bottom: var(--s4);
}

label {
  font-weight: 500;
}

.in-wrap {
  position: relative;
  width: 100%;
}

.in {
  width: 100%;
  height: 48px;
  padding: 0 50px 0 var(--s3);
  border: 1px solid var(--line-input);
  border-radius: var(--radius-sm);
  font: inherit;
  color: var(--ink);
  background: var(--w);
}

.in[aria-invalid='true'] {
  border-color: var(--error);
}

.eye-btn {
  position: absolute;
  right: 3px;
  top: 3px;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--mut);
  cursor: pointer;
}

.eye-btn:hover {
  background: var(--mint);
  color: var(--g7);
}

.hint {
  color: var(--mut);
  font-size: 13px;
  line-height: 16px;
}

.err {
  color: var(--error);
  font-size: 13px;
  line-height: 16px;
}
</style>
