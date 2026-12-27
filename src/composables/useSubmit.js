import { ref } from 'vue'

import { getErrorMessage } from '@/utils/errors'

/**
 * Wraps a submit action. `submitting` is set before any await, so a double click
 * cannot send the request twice, and it is always reset when the request ends.
 */
export function useSubmit(action) {
  const submitting = ref(false)
  const errorMessage = ref('')

  async function submit(...args) {
    if (submitting.value) return
    submitting.value = true
    errorMessage.value = ''
    try {
      await action(...args)
    } catch (error) {
      errorMessage.value = getErrorMessage(error)
    } finally {
      submitting.value = false
    }
  }

  return { submitting, errorMessage, submit }
}
