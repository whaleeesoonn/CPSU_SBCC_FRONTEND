import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import LoginPage from '../LoginPage.vue'
import { signInPortal } from '@/services/authService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/authService', () => ({ signInPortal: vi.fn() }))

function mountPage() {
  return mount(LoginPage, { global: { plugins: [createPinia()] } })
}

describe('LoginPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('switches between Student and Faculty without linking to admin portal', async () => {
    const wrapper = mountPage()
    expect(wrapper.text()).toContain('Capstone Group ID')
    expect(wrapper.text()).not.toContain('admin-login')
    expect(wrapper.text()).not.toContain('Forgot password')

    await wrapper.findAll('[role="tab"]')[1].trigger('click')
    expect(wrapper.text()).toContain('Faculty ID')
  })

  it('shows inline errors for empty fields and sends nothing', async () => {
    const wrapper = mountPage()
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Enter your Capstone Group ID.')
    expect(wrapper.text()).toContain('Enter your password.')
    expect(signInPortal).not.toHaveBeenCalled()
  })

  it('keeps typed ID and restores button on wrong password', async () => {
    signInPortal.mockRejectedValue({
      response: { status: 401, data: { detail: 'Invalid ID or password.' } },
    })
    const wrapper = mountPage()
    const [idInput, pwInput] = wrapper.findAll('input')
    await idInput.setValue('  grp-01  ')
    await pwInput.setValue('wrong')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(signInPortal).toHaveBeenCalledWith({
      role: 'student',
      username: 'grp-01',
      password: 'wrong',
    })
    expect(wrapper.text()).toContain('Invalid ID or password.')
    expect(idInput.element.value).toBe('  grp-01  ')
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined()
  })

  it('prevents double-click submit while signing in', async () => {
    let resolveLogin
    signInPortal.mockReturnValue(new Promise((resolve) => (resolveLogin = resolve)))
    const wrapper = mountPage()
    const [idInput, pwInput] = wrapper.findAll('input')
    await idInput.setValue('grp-01')
    await pwInput.setValue('pass')

    await wrapper.find('form').trigger('submit')
    await wrapper.find('form').trigger('submit')
    expect(signInPortal).toHaveBeenCalledTimes(1)
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined()

    resolveLogin({ role: 'student', must_change_password: true, active_member_id: null })
    await flushPromises()
    expect(push).toHaveBeenCalledWith({ name: 'change-password' })
  })

  it('routes faculty with completed password to faculty dashboard', async () => {
    signInPortal.mockResolvedValue({ role: 'faculty', must_change_password: false })
    const wrapper = mountPage()
    await wrapper.findAll('[role="tab"]')[1].trigger('click')
    const [idInput, pwInput] = wrapper.findAll('input')
    await idInput.setValue('fac-01')
    await pwInput.setValue('pass')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(push).toHaveBeenCalledWith({ name: 'faculty-dashboard' })
  })
})
