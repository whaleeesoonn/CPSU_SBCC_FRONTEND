<script setup>
import { computed, useId } from 'vue'

const model = defineModel({ type: String, default: '' })

const props = defineProps({
  label: { type: String, required: true },
  type: { type: String, default: 'text' },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  autocomplete: { type: String, default: 'off' },
  inputmode: { type: String, default: undefined },
  maxlength: { type: Number, default: undefined },
  required: { type: Boolean, default: false },
})

const inputId = useId()
const hintId = `${inputId}-hint`
const errorId = `${inputId}-error`
const describedBy = computed(() => {
  const ids = []
  if (props.hint) ids.push(hintId)
  if (props.error) ids.push(errorId)
  return ids.join(' ') || undefined
})
</script>

<template>
  <div class="fld">
    <label :for="inputId">{{ label }}</label>
    <input
      :id="inputId"
      v-model="model"
      class="in"
      :type="type"
      :autocomplete="autocomplete"
      :inputmode="inputmode"
      :maxlength="maxlength"
      :required="required"
      :aria-invalid="error ? 'true' : 'false'"
      :aria-describedby="describedBy"
    />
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

.in[aria-invalid='true'] {
  border-color: var(--error);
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
