import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import AssessmentPage from '../AssessmentPage.vue'
import { beginUrlAssessment, getAssessmentDetail } from '@/services/assessmentService'

const replace = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '42' } }),
  useRouter: () => ({ replace }),
}))
vi.mock('@/services/assessmentService', () => ({
  getAssessmentDetail: vi.fn(),
  beginUrlAssessment: vi.fn(),
}))

describe('AssessmentPage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('restores progress on mount, polls, and stops polling on unmount or completion', async () => {
    getAssessmentDetail
      .mockResolvedValueOnce({
        id: 42,
        status: 'running',
        progress: 30,
        currentStage: 'ZAP scan',
        startedAt: new Date().toISOString(),
        targetUrl: 'https://app.example.com',
        controlResults: [],
        findings: [],
      })
      .mockResolvedValueOnce({
        id: 42,
        status: 'completed',
        progress: 100,
        currentStage: 'Completed',
        targetUrl: 'https://app.example.com',
        score: 75.0,
        coverage: 45.0,
        verdict: 'Incomplete',
        verdictVariant: 'na',
        controlResults: [
          {
            controlId: 'C04',
            controlName: 'HTTPS with valid certificate',
            severity: 'high',
            weight: 7,
            result: 'pass',
            resultMeta: { label: 'Pass', variant: 'pass' },
            reason: 'URL check passed.',
          },
        ],
        findings: [],
      })

    const wrapper = mount(AssessmentPage)
    await flushPromises()
    expect(wrapper.text()).toContain('30%')
    expect(wrapper.text()).toContain('ZAP scan')

    await vi.advanceTimersByTimeAsync(3100)
    await flushPromises()
    expect(wrapper.text()).toContain('75%')
    expect(wrapper.text()).toContain('Incomplete')

    // Leaving page stops polling (no extra calls after unmount).
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(6000)
    expect(getAssessmentDetail).toHaveBeenCalledTimes(2)
  })

  it('shows Scan Error and retries when Retry Scan is clicked', async () => {
    getAssessmentDetail.mockResolvedValue({
      id: 42,
      status: 'error',
      progress: 30,
      currentStage: 'ZAP scan',
      targetUrl: 'https://app.example.com',
      verdict: 'Scan Error',
      errorMessage: 'ZAP scanner (Docker) is unavailable.',
      controlResults: [],
      findings: [],
    })
    beginUrlAssessment.mockResolvedValue({
      id: 43,
      status: 'queued',
      progress: 0,
      currentStage: 'Queued',
      targetUrl: 'https://app.example.com',
      controlResults: [],
      findings: [],
    })

    const wrapper = mount(AssessmentPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Scan Error')
    expect(wrapper.text()).toContain('30%')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Retry Scan')
      .trigger('click')
    await flushPromises()

    expect(beginUrlAssessment).toHaveBeenCalledTimes(1)
    expect(replace).toHaveBeenCalledWith({ name: 'student-assessment', params: { id: 43 } })
  })
})
