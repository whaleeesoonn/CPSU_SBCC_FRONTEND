import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AdminTitlesPage from '../AdminTitlesPage.vue'
import { getActiveFacultyOptions } from '@/services/groupService'
import { getAdminTitles, updateGroupAdviser } from '@/services/titleService'

vi.mock('@/services/groupService', () => ({
  getActiveFacultyOptions: vi.fn(),
}))

vi.mock('@/services/titleService', () => ({
  getAdminTitles: vi.fn(),
  updateGroupAdviser: vi.fn(),
}))

const sampleTitle = {
  id: 1,
  groupId: 5,
  groupCode: 'grp-01',
  groupName: 'Team Alpha',
  adviserId: '10',
  adviserName: 'Prof. Santos',
  title: 'CPSU Security Checker',
  status: 'pending',
  statusMeta: { label: 'Pending', variant: 'review' },
  submittedAt: 'Dec 26, 2026',
}

describe('AdminTitlesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getActiveFacultyOptions.mockResolvedValue([
      { id: 10, label: 'Prof. Santos (fac-01)' },
      { id: 11, label: 'Prof. Cruz (fac-02)' },
    ])
  })

  it('shows empty state when no titles exist', async () => {
    getAdminTitles.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 })
    const wrapper = mount(AdminTitlesPage)
    await flushPromises()

    expect(wrapper.text()).toContain('No capstone titles found.')
  })

  it('shows error state and retries', async () => {
    getAdminTitles.mockRejectedValueOnce({ response: { data: { detail: 'Load failed.' } } })
    const wrapper = mount(AdminTitlesPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Load failed.')

    getAdminTitles.mockResolvedValueOnce({ items: [sampleTitle], total: 1, page: 1, pageSize: 20 })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Retry')
      .trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('CPSU Security Checker')
    const buttonLabels = wrapper.findAll('button').map((b) => b.text())
    expect(buttonLabels).not.toContain('Approve title')
    expect(buttonLabels).not.toContain('Return with remarks')
  })

  it('reassigns adviser and reloads list', async () => {
    getAdminTitles.mockResolvedValue({ items: [sampleTitle], total: 1, page: 1, pageSize: 20 })
    updateGroupAdviser.mockResolvedValue()

    const wrapper = mount(AdminTitlesPage)
    await flushPromises()

    const rowSelect = wrapper.find('tbody select')
    await rowSelect.setValue('11')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Save')
      .trigger('click')
    await flushPromises()

    expect(updateGroupAdviser).toHaveBeenCalledWith(5, '11')
    expect(getAdminTitles).toHaveBeenCalledTimes(2)
  })
})
