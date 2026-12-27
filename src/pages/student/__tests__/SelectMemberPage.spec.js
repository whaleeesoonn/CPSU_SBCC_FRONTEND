import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import SelectMemberPage from '../SelectMemberPage.vue'
import { chooseActiveMember, getGroupMembers } from '@/services/authService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/authService', () => ({
  getGroupMembers: vi.fn(),
  chooseActiveMember: vi.fn(),
  signOut: vi.fn(),
}))

const membersList = [
  { id: 1, fullName: 'Juan Dela Cruz', studentNumber: '2023-0001' },
  { id: 2, fullName: 'Maria Clara', studentNumber: '2023-0002' },
  { id: 3, fullName: 'Pedro Penduko', studentNumber: '2023-0003' },
]

function mountPage() {
  return mount(SelectMemberPage, { global: { plugins: [createPinia()] } })
}

describe('SelectMemberPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('shows loading state then renders group members', async () => {
    getGroupMembers.mockReturnValue(new Promise(() => {}))
    const wrapper = mountPage()
    expect(wrapper.text()).toContain('Loading group members...')
  })

  it('shows error state and retries', async () => {
    getGroupMembers.mockRejectedValueOnce({ response: { data: { detail: 'Load failed.' } } })
    const wrapper = mountPage()
    await flushPromises()
    expect(wrapper.text()).toContain('Load failed.')

    getGroupMembers.mockResolvedValueOnce(membersList)
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Retry')
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Maria Clara')
    expect(wrapper.text()).toContain('2023-0002')
  })

  it('requires a selection and redirects to student dashboard on submit', async () => {
    getGroupMembers.mockResolvedValue(membersList)
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    expect(wrapper.text()).toContain('Select the group member using this account.')
    expect(chooseActiveMember).not.toHaveBeenCalled()

    chooseActiveMember.mockResolvedValue({
      role: 'student',
      must_change_password: false,
      active_member_id: 2,
    })
    await wrapper.findAll('input[type="radio"]')[1].setValue(true)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(chooseActiveMember).toHaveBeenCalledWith(2)
    expect(push).toHaveBeenCalledWith({ name: 'student-dashboard' })
  })
})
