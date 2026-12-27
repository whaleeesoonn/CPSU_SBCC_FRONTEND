import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import AdminLoginPage from '../AdminLoginPage.vue'
import { signInAdmin } from '@/services/authService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/authService', () => ({ signInAdmin: vi.fn() }))

const adminUser = {
  role: 'admin',
  must_change_password: false,
  totp_setup_required: false,
}

function mountPage() {
  return mount(AdminLoginPage, { global: { plugins: [createPinia()] } })
}

async function fillAndSubmit(wrapper, { username = '', password = '', code = '' }) {
  const [usernameInput, passwordInput, codeInput] = wrapper.findAll('input')
  await usernameInput.setValue(username)
  await passwordInput.setValue(password)
  await codeInput.setValue(code)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

describe('AdminLoginPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('shows inline errors and sends nothing when fields are empty', async () => {
    const wrapper = mountPage()
    await fillAndSubmit(wrapper, { username: '   ', password: '' })

    expect(wrapper.text()).toContain('Enter your username.')
    expect(wrapper.text()).toContain('Enter your password.')
    expect(signInAdmin).not.toHaveBeenCalled()
  })

  it('rejects a code that is not 6 digits', async () => {
    const wrapper = mountPage()
    await fillAndSubmit(wrapper, { username: 'admin', password: 'x', code: '12ab' })

    expect(wrapper.text()).toContain('The code must be 6 digits.')
    expect(signInAdmin).not.toHaveBeenCalled()
  })

  it('trims the username, keeps typed values and shows the server error', async () => {
    signInAdmin.mockRejectedValue({
      response: { status: 401, data: { detail: 'Invalid username, password or code.' } },
    })
    const wrapper = mountPage()
    await fillAndSubmit(wrapper, { username: '  admin  ', password: ' pass ', code: '' })

    expect(signInAdmin).toHaveBeenCalledWith({ username: 'admin', password: ' pass ', code: '' })
    expect(wrapper.text()).toContain('Invalid username, password or code.')
    expect(wrapper.findAll('input')[0].element.value).toBe('  admin  ')
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined()
  })

  it('goes to the next step after a successful sign in', async () => {
    signInAdmin.mockResolvedValue(adminUser)
    const wrapper = mountPage()
    await fillAndSubmit(wrapper, { username: 'admin', password: 'x', code: '123456' })

    expect(push).toHaveBeenCalledWith({ name: 'admin-dashboard' })
  })
})
