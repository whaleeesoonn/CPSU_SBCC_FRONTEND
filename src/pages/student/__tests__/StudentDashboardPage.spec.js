import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import StudentDashboardPage from '../StudentDashboardPage.vue'
import { getStudentTitle } from '@/services/titleService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/titleService', () => ({ getStudentTitle: vi.fn() }))

function mountPage() {
  return mount(StudentDashboardPage, { global: { plugins: [createPinia()] } })
}

describe('StudentDashboardPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('shows title status and lock notice when pending', async () => {
    getStudentTitle.mockResolvedValue({
      adviserName: 'Prof. Santos',
      canSubmit: false,
      title: {
        title: 'CPSU Security Checker',
        status: 'pending',
        statusMeta: { label: 'Pending', variant: 'review' },
        facultyRemarks: null,
      },
    })

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('CPSU Security Checker')
    expect(wrapper.text()).toContain('Pending')
    expect(wrapper.text()).toContain('Scans stay locked')
  })

  it('shows error state and retries', async () => {
    getStudentTitle.mockRejectedValueOnce({ response: { data: { detail: 'Load failed.' } } })
    const wrapper = mountPage()
    await flushPromises()
    expect(wrapper.text()).toContain('Load failed.')

    getStudentTitle.mockResolvedValueOnce({ adviserName: null, canSubmit: false, title: null })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Retry')
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Not submitted')
  })
})
