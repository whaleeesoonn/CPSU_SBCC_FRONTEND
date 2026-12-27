import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'

import PasswordField from '../PasswordField.vue'

describe('PasswordField', () => {
  it('hides password by default and toggles with mouse click without clearing text', async () => {
    const wrapper = mount(PasswordField, {
      props: { label: 'Password', modelValue: 'Secret-123456' },
    })

    const input = wrapper.find('input')
    const toggle = wrapper.find('button[type="button"]')

    expect(input.attributes('type')).toBe('password')
    expect(toggle.attributes('aria-label')).toBe('Show password')
    expect(input.attributes('autocomplete')).toBe('current-password')

    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('text')
    expect(toggle.attributes('aria-label')).toBe('Hide password')
    expect(input.element.value).toBe('Secret-123456')

    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('password')
    expect(toggle.attributes('aria-label')).toBe('Show password')
  })

  it('does not submit an enclosing form when clicked or activated via keyboard, and hides on submit', async () => {
    const onSubmit = vi.fn()
    const WrapperForm = defineComponent({
      components: { PasswordField },
      setup() {
        const pw = ref('My-Pass-123456')
        const fieldRef = ref(null)
        function submit() {
          fieldRef.value?.hide()
          onSubmit()
        }
        return { pw, fieldRef, submit }
      },
      template: `
        <form @submit.prevent="submit" style="width: 375px">
          <PasswordField ref="fieldRef" v-model="pw" label="Password" autocomplete="new-password" />
          <button type="submit">Save</button>
        </form>
      `,
    })

    const wrapper = mount(WrapperForm)
    const toggle = wrapper.find('button.eye-btn')
    const input = wrapper.find('input')

    expect(input.attributes('autocomplete')).toBe('new-password')

    // Click and keyboard Enter/Space on type="button" must not trigger form submit.
    await toggle.trigger('click')
    await toggle.trigger('keydown.enter')
    await toggle.trigger('keydown.space')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(input.attributes('type')).toBe('text')

    // Submitting hides the password again.
    await wrapper.find('form').trigger('submit')
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(input.attributes('type')).toBe('password')
  })
})
