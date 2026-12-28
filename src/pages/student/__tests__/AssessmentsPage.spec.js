import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import AssessmentsPage from '../AssessmentsPage.vue'
import { getAssessmentsList } from '@/services/assessmentService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/assessmentService', () => ({
  getAssessmentsList: vi.fn(),
  beginUrlAssessment: vi.fn(),
}))

describe('AssessmentsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows empty state when no assessments exist', async () => {
    getAssessmentsList.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      hasActiveScan: false,
    })

    const wrapper = mount(AssessmentsPage)
    await flushPromises()

    expect(wrapper.text()).toContain('No past assessments yet.')
    const startBtn = wrapper.findAll('button').find((b) => b.text().includes('Start Assessment'))
    expect(startBtn.attributes('disabled')).toBeUndefined()
  })

  it('shows active queued scan with queue position, disables Start Assessment, and polls until done', async () => {
    getAssessmentsList
      .mockResolvedValueOnce({
        items: [
          {
            id: 10,
            status: 'queued',
            progress: 0,
            currentStage: 'Queued',
            queuePosition: 2,
            targetUrl: 'https://app.example.com',
            verdictVariant: 'running',
            score: null,
          },
          {
            id: 9,
            status: 'completed',
            progress: 100,
            currentStage: 'Completed',
            targetUrl: 'https://old.example.com',
            verdict: 'Incomplete',
            verdictVariant: 'na',
            score: 80,
            completedAt: 'Dec 27, 2026',
          },
        ],
        total: 2,
        page: 1,
        pageSize: 20,
        hasActiveScan: true,
      })
      .mockResolvedValueOnce({
        items: [
          {
            id: 10,
            status: 'completed',
            progress: 100,
            currentStage: 'Completed',
            targetUrl: 'https://app.example.com',
            verdict: 'Incomplete',
            verdictVariant: 'na',
            score: 85,
            completedAt: 'Dec 27, 2026',
          },
        ],
        total: 2,
        page: 1,
        pageSize: 20,
        hasActiveScan: false,
      })

    const wrapper = mount(AssessmentsPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Queue position: #2')
    expect(wrapper.text()).toContain('https://old.example.com')
    const startBtn = wrapper.findAll('button').find((b) => b.text().includes('Start Assessment'))
    expect(startBtn.attributes('disabled')).toBeDefined()

    // Polling picks up completion
    await vi.advanceTimersByTimeAsync(3100)
    await flushPromises()
    expect(wrapper.text()).toContain('85%')

    // Leaving page stops polling
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(6000)
    expect(getAssessmentsList).toHaveBeenCalledTimes(2)
  })
})
