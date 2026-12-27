import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AdminStudentGroupsPage from '../AdminStudentGroupsPage.vue'
import {
  addGroup,
  editGroup,
  getActiveFacultyOptions,
  getGroupList,
  resetGroupPassword,
} from '@/services/groupService'

vi.mock('@/services/groupService', () => ({
  getGroupList: vi.fn(),
  getActiveFacultyOptions: vi.fn(),
  addGroup: vi.fn(),
  editGroup: vi.fn(),
  resetGroupPassword: vi.fn(),
}))

const sampleGroup = {
  id: 1,
  groupId: 'grp-01',
  groupName: 'Team Alpha',
  adviserId: 10,
  adviserName: 'Prof. Santos',
  isActive: true,
  mustChangePassword: true,
  members: [
    { id: 1, fullName: 'Juan', studentNumber: '2023-0001' },
    { id: 2, fullName: 'Maria', studentNumber: '2023-0002' },
    { id: 3, fullName: 'Pedro', studentNumber: '2023-0003' },
  ],
}

describe('AdminStudentGroupsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getActiveFacultyOptions.mockResolvedValue([{ id: 10, label: 'Prof. Santos (fac-01)' }])
  })

  it('shows empty state when no groups exist', async () => {
    getGroupList.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 })
    const wrapper = mount(AdminStudentGroupsPage)
    await flushPromises()

    expect(wrapper.text()).toContain('No student groups found.')
  })

  it('shows error state and retries', async () => {
    getGroupList.mockRejectedValueOnce({ response: { data: { detail: 'Load failed.' } } })
    const wrapper = mount(AdminStudentGroupsPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Load failed.')

    getGroupList.mockResolvedValueOnce({ items: [sampleGroup], total: 1, page: 1, pageSize: 20 })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Retry')
      .trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('grp-01')
    expect(wrapper.text()).toContain('Team Alpha')
    expect(wrapper.text()).toContain('Prof. Santos')
  })

  it('validates all 3 members and shows temporary password once on success', async () => {
    getGroupList.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 })
    const wrapper = mount(AdminStudentGroupsPage)
    await flushPromises()

    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Create Student Group'))
      .trigger('click')
    await wrapper.findAll('form')[0].trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Enter full name and student number for all 3 members.')
    expect(addGroup).not.toHaveBeenCalled()

    addGroup.mockResolvedValue({ group: sampleGroup, temporaryPassword: 'Group-Temp-Password-1' })
    getGroupList.mockResolvedValue({ items: [sampleGroup], total: 1, page: 1, pageSize: 20 })

    const form = wrapper.findAll('form')[0]
    const inputs = form.findAll('input')
    await inputs[0].setValue('grp-01')
    await inputs[1].setValue('Team Alpha')
    await form.find('select').setValue('10')
    await inputs[2].setValue('Juan')
    await inputs[3].setValue('2023-0001')
    await inputs[4].setValue('Maria')
    await inputs[5].setValue('2023-0002')
    await inputs[6].setValue('Pedro')
    await inputs[7].setValue('2023-0003')
    await form.trigger('submit')
    await flushPromises()

    expect(addGroup).toHaveBeenCalled()
    expect(wrapper.find('input[readonly]').element.value).toBe('Group-Temp-Password-1')
  })

  it('requires confirmation before deactivating or resetting password', async () => {
    getGroupList.mockResolvedValue({ items: [sampleGroup], total: 1, page: 1, pageSize: 20 })
    editGroup.mockResolvedValue({ ...sampleGroup, isActive: false })
    resetGroupPassword.mockResolvedValue({
      group: sampleGroup,
      temporaryPassword: 'Reset-Group-Pass-9',
    })

    const wrapper = mount(AdminStudentGroupsPage)
    await flushPromises()

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Deactivate')
      .trigger('click')
    expect(wrapper.text()).toContain('Deactivate student group')
    expect(editGroup).not.toHaveBeenCalled()

    await wrapper
      .findAll('button')
      .filter((b) => b.text() === 'Deactivate')[0]
      .trigger('click')
    await flushPromises()
    expect(editGroup).toHaveBeenCalledWith(1, { isActive: false })

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Reset password')
      .trigger('click')
    expect(wrapper.text()).toContain('Reset group password')
    expect(resetGroupPassword).not.toHaveBeenCalled()

    await wrapper
      .findAll('button')
      .filter((b) => b.text() === 'Reset password')[0]
      .trigger('click')
    await flushPromises()

    expect(resetGroupPassword).toHaveBeenCalledWith(1)
    expect(wrapper.find('input[readonly]').element.value).toBe('Reset-Group-Pass-9')
  })
})
