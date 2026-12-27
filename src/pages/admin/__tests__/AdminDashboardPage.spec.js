import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AdminDashboardPage from '../AdminDashboardPage.vue'
import { getDashboardActivity, getDashboardSummary } from '@/services/dashboardService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/dashboardService', () => ({
  getDashboardSummary: vi.fn(),
  getDashboardActivity: vi.fn(),
}))

const sampleSummary = {
  totalGroups: 4,
  totalFaculty: 2,
  activeAccounts: 5,
  deactivatedAccounts: 1,
  groupsWithoutAdviser: 2,
  pendingTitles: 3,
}

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows loading state while requests are in flight', () => {
    getDashboardSummary.mockReturnValue(new Promise(() => {}))
    getDashboardActivity.mockReturnValue(new Promise(() => {}))
    const wrapper = mount(AdminDashboardPage)

    expect(wrapper.text()).toContain('Loading summary...')
    expect(wrapper.text()).toContain('Loading activity...')
  })

  it('shows summary counts, report placeholder, and activity rows on success', async () => {
    getDashboardSummary.mockResolvedValue(sampleSummary)
    getDashboardActivity.mockResolvedValue([
      {
        id: 1,
        time: 'Dec 26, 2026, 3:00 PM',
        action: 'Signed in',
        actor: 'Test admin1',
        target: 'user #1',
      },
    ])

    const wrapper = mount(AdminDashboardPage)
    await flushPromises()

    expect(wrapper.text()).toContain('4')
    expect(wrapper.text()).toContain('Not available until reports exist.')
    expect(wrapper.text()).toContain('Signed in')
    expect(wrapper.text()).toContain('Test admin1')
  })

  it('shows empty state when there is no account activity', async () => {
    getDashboardSummary.mockResolvedValue(sampleSummary)
    getDashboardActivity.mockResolvedValue([])

    const wrapper = mount(AdminDashboardPage)
    await flushPromises()

    expect(wrapper.text()).toContain('No account activity yet.')
  })

  it('shows error states and retries when clicked', async () => {
    getDashboardSummary.mockRejectedValueOnce({ response: { data: { detail: 'Summary failed.' } } })
    getDashboardActivity.mockRejectedValueOnce({
      response: { data: { detail: 'Activity failed.' } },
    })

    const wrapper = mount(AdminDashboardPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Summary failed.')
    expect(wrapper.text()).toContain('Activity failed.')

    getDashboardSummary.mockResolvedValueOnce(sampleSummary)
    getDashboardActivity.mockResolvedValueOnce([])

    const retryButtons = wrapper.findAll('button').filter((b) => b.text() === 'Retry')
    await retryButtons[0].trigger('click')
    await retryButtons[1].trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('No account activity yet.')
  })

  it('navigates to student groups and faculty pages from quick actions', async () => {
    getDashboardSummary.mockResolvedValue(sampleSummary)
    getDashboardActivity.mockResolvedValue([])

    const wrapper = mount(AdminDashboardPage)
    await flushPromises()

    const buttons = wrapper.findAll('button')
    await buttons.find((b) => b.text().includes('Create Student Group')).trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'admin-student-groups' })

    await buttons.find((b) => b.text().includes('Create Faculty')).trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'admin-faculty' })
  })
})
