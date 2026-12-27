import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import FacultyDashboardPage from '../FacultyDashboardPage.vue'
import { getFacultyDashboardSummary } from '@/services/dashboardService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/dashboardService', () => ({ getFacultyDashboardSummary: vi.fn() }))

function mountPage() {
  return mount(FacultyDashboardPage, { global: { plugins: [createPinia()] } })
}

describe('FacultyDashboardPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('shows advisee and title counts and navigates to approvals', async () => {
    getFacultyDashboardSummary.mockResolvedValue({
      adviseeGroups: 3,
      pendingTitles: 2,
      approvedTitles: 1,
      returnedTitles: 0,
    })

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('3')
    expect(wrapper.text()).toContain('2')

    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Review Title Approvals'))
      .trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'faculty-title-approvals' })
  })

  it('shows error state and retries', async () => {
    getFacultyDashboardSummary.mockRejectedValueOnce({
      response: { data: { detail: 'Load failed.' } },
    })
    const wrapper = mountPage()
    await flushPromises()
    expect(wrapper.text()).toContain('Load failed.')

    getFacultyDashboardSummary.mockResolvedValueOnce({
      adviseeGroups: 0,
      pendingTitles: 0,
      approvedTitles: 0,
      returnedTitles: 0,
    })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Retry')
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Advisee groups')
  })
})
