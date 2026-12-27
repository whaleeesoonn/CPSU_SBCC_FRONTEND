import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AdminFacultyPage from '../AdminFacultyPage.vue'
import {
  addFaculty,
  editFaculty,
  getFacultyList,
  resetFacultyPassword,
} from '@/services/facultyService'

vi.mock('@/services/facultyService', () => ({
  getFacultyList: vi.fn(),
  addFaculty: vi.fn(),
  editFaculty: vi.fn(),
  resetFacultyPassword: vi.fn(),
}))

const sampleFaculty = {
  id: 2,
  facultyId: 'fac-001',
  fullName: 'Prof. Maria Santos',
  isActive: true,
  mustChangePassword: true,
  createdAt: 'Dec 26, 2026, 3:00 PM',
}

describe('AdminFacultyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows empty state when no faculty exist', async () => {
    getFacultyList.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 })
    const wrapper = mount(AdminFacultyPage)
    await flushPromises()

    expect(wrapper.text()).toContain('No faculty accounts found.')
  })

  it('shows error state and retries', async () => {
    getFacultyList.mockRejectedValueOnce({ response: { data: { detail: 'Load failed.' } } })
    const wrapper = mount(AdminFacultyPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Load failed.')

    getFacultyList.mockResolvedValueOnce({
      items: [sampleFaculty],
      total: 1,
      page: 1,
      pageSize: 20,
    })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Retry')
      .trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('fac-001')
    expect(wrapper.text()).toContain('Prof. Maria Santos')
  })

  it('validates create form and shows temporary password once on success', async () => {
    getFacultyList.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 })
    const wrapper = mount(AdminFacultyPage)
    await flushPromises()

    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Create Faculty'))
      .trigger('click')
    await wrapper.findAll('form')[0].trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Use 3 to 50 characters')
    expect(wrapper.text()).toContain('Enter the full name.')
    expect(addFaculty).not.toHaveBeenCalled()

    addFaculty.mockResolvedValue({ faculty: sampleFaculty, temporaryPassword: 'Temp-Password-99' })
    getFacultyList.mockResolvedValue({ items: [sampleFaculty], total: 1, page: 1, pageSize: 20 })

    const inputs = wrapper.findAll('form')[0].findAll('input')
    await inputs[0].setValue('fac-001')
    await inputs[1].setValue('Prof. Maria Santos')
    await wrapper.findAll('form')[0].trigger('submit')
    await flushPromises()

    expect(addFaculty).toHaveBeenCalledWith({
      facultyId: 'fac-001',
      fullName: 'Prof. Maria Santos',
    })
    expect(wrapper.find('input[readonly]').element.value).toBe('Temp-Password-99')
  })

  it('requires confirmation before deactivating and resetting password', async () => {
    getFacultyList.mockResolvedValue({ items: [sampleFaculty], total: 1, page: 1, pageSize: 20 })
    editFaculty.mockResolvedValue({ ...sampleFaculty, isActive: false })
    resetFacultyPassword.mockResolvedValue({
      faculty: sampleFaculty,
      temporaryPassword: 'New-Reset-Pass-1',
    })

    const wrapper = mount(AdminFacultyPage)
    await flushPromises()

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Deactivate')
      .trigger('click')
    expect(wrapper.text()).toContain('Deactivate faculty account')
    expect(editFaculty).not.toHaveBeenCalled()

    await wrapper
      .findAll('button')
      .filter((b) => b.text() === 'Deactivate')[0]
      .trigger('click')
    await flushPromises()
    expect(editFaculty).toHaveBeenCalledWith(2, { isActive: false })

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Reset password')
      .trigger('click')
    expect(wrapper.text()).toContain('Reset faculty password')
    expect(resetFacultyPassword).not.toHaveBeenCalled()

    await wrapper
      .findAll('button')
      .filter((b) => b.text() === 'Reset password')[0]
      .trigger('click')
    await flushPromises()

    expect(resetFacultyPassword).toHaveBeenCalledWith(2)
    expect(wrapper.find('input[readonly]').element.value).toBe('New-Reset-Pass-1')
  })
})
