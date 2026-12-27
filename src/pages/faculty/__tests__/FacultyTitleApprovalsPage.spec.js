import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import FacultyTitleApprovalsPage from '../FacultyTitleApprovalsPage.vue'
import { approveTitle, getFacultyTitles, returnTitle } from '@/services/titleService'

vi.mock('@/services/titleService', () => ({
  getFacultyTitles: vi.fn(),
  approveTitle: vi.fn(),
  returnTitle: vi.fn(),
}))

const pendingItem = {
  id: 1,
  groupId: 'grp-01',
  groupName: 'Team Alpha',
  members: [{ fullName: 'Juan', studentNumber: '2023-0001' }],
  title: 'CPSU Security Checker',
  description: 'Checks student web systems.',
  status: 'pending',
  statusMeta: { label: 'Pending', variant: 'review' },
  facultyRemarks: null,
  submittedByName: 'Juan',
  submittedAt: 'Dec 26, 2026',
  decidedAt: '—',
  similarityWarning: '',
}

describe('FacultyTitleApprovalsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows empty state when no advisee titles exist', async () => {
    getFacultyTitles.mockResolvedValue([])
    const wrapper = mount(FacultyTitleApprovalsPage)
    await flushPromises()

    expect(wrapper.text()).toContain('No advisee titles found.')
  })

  it('requires remarks when returning a title', async () => {
    getFacultyTitles.mockResolvedValue([pendingItem])
    const wrapper = mount(FacultyTitleApprovalsPage)
    await flushPromises()

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Return with remarks')
      .trigger('click')

    expect(wrapper.text()).toContain('Remarks are required when returning a title.')
    expect(returnTitle).not.toHaveBeenCalled()

    returnTitle.mockResolvedValue({
      ...pendingItem,
      status: 'returned',
      statusMeta: { label: 'Returned', variant: 'fail' },
      facultyRemarks: 'Clarify scope.',
    })
    await wrapper.find('textarea').setValue('Clarify scope.')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Return with remarks')
      .trigger('click')
    await flushPromises()

    expect(returnTitle).toHaveBeenCalledWith(1, 'Clarify scope.')
    expect(wrapper.text()).toContain('Returned')
  })

  it('approves a pending title and prevents double-click', async () => {
    getFacultyTitles.mockResolvedValue([pendingItem])
    let resolveApprove
    approveTitle.mockReturnValue(new Promise((resolve) => (resolveApprove = resolve)))

    const wrapper = mount(FacultyTitleApprovalsPage)
    await flushPromises()

    const approveBtn = wrapper.findAll('button').find((b) => b.text() === 'Approve title')
    await approveBtn.trigger('click')
    await approveBtn.trigger('click')
    expect(approveTitle).toHaveBeenCalledTimes(1)

    resolveApprove({
      ...pendingItem,
      status: 'approved',
      statusMeta: { label: 'Approved', variant: 'pass' },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('Approved')
  })
})
