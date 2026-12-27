import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import ChangePasswordPage from '../ChangePasswordPage.vue'
import { updatePassword } from '@/services/authService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/authService', () => ({
  updatePassword: vi.fn(),
  signOut: vi.fn(),
}))

function mountPage() {
  return mount(ChangePasswordPage, { global: { plugins: [createPinia()] } })
}

describe('ChangePasswordPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('validates current, length, and confirmation fields', async () => {
    const wrapper = mountPage()
    const [currentInput, newInput, confirmInput] = wrapper.findAll('input')
    await currentInput.setValue('')
    await newInput.setValue('short')
    await confirmInput.setValue('different')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Enter your current password.')
    expect(wrapper.text()).toContain('Use at least 12 characters.')
    expect(wrapper.text()).toContain('The passwords do not match.')
    expect(updatePassword).not.toHaveBeenCalled()
  })

  it('redirects students to select-member after changing password', async () => {
    updatePassword.mockResolvedValue({
      role: 'student',
      must_change_password: false,
      active_member_id: null,
    })
    const wrapper = mountPage()
    const [currentInput, newInput, confirmInput] = wrapper.findAll('input')
    await currentInput.setValue('Temp-Pass-1234')
    await newInput.setValue('New-Strong-Pass-99')
    await confirmInput.setValue('New-Strong-Pass-99')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(push).toHaveBeenCalledWith({ name: 'select-member' })
  })

  it('redirects faculty to faculty-dashboard after changing password', async () => {
    updatePassword.mockResolvedValue({
      role: 'faculty',
      must_change_password: false,
    })
    const wrapper = mountPage()
    const [currentInput, newInput, confirmInput] = wrapper.findAll('input')
    await currentInput.setValue('Temp-Pass-1234')
    await newInput.setValue('New-Strong-Pass-99')
    await confirmInput.setValue('New-Strong-Pass-99')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(push).toHaveBeenCalledWith({ name: 'faculty-dashboard' })
  })
})
