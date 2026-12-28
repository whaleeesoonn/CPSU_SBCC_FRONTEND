import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ReadyToScanPage from '../ReadyToScanPage.vue'
import { beginUrlAssessment, getAssessmentsList } from '@/services/assessmentService'
import { getVerificationState } from '@/services/verificationService'

const push = vi.fn()
const replace = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push, replace }) }))
vi.mock('@/services/verificationService', () => ({
  getVerificationState: vi.fn(),
}))
vi.mock('@/services/assessmentService', () => ({
  beginUrlAssessment: vi.fn(),
  getAssessmentsList: vi.fn(),
}))

describe('ReadyToScanPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAssessmentsList.mockResolvedValue({ items: [], total: 0, hasActiveScan: false })
  })

  it('redirects back to verification if authorization is not complete', async () => {
    getVerificationState.mockResolvedValue({
      currentStep: 2,
      titleApproved: true,
      canAccessReady: false,
    })
    mount(ReadyToScanPage)
    await flushPromises()

    expect(replace).toHaveBeenCalledWith({ name: 'student-verification' })
  })

  it('keeps Start Assessment disabled for zip_only', async () => {
    getVerificationState.mockResolvedValue({
      currentStep: 4,
      titleApproved: true,
      titleText: 'CPSU Security Checker',
      canAccessReady: true,
      scanChoice: 'zip_only',
      targetUrl: '',
      zipPayload: '{"group_id":"grp-01","token":"t"}',
      declaredByName: 'Juan Dela Cruz',
      declaredAt: 'Dec 27, 2026',
    })

    const wrapper = mount(ReadyToScanPage)
    await flushPromises()

    expect(wrapper.text()).toContain('ZIP scanning is not built yet.')
    const startBtn = wrapper.findAll('button').find((b) => b.text().includes('Start Assessment'))
    expect(startBtn.attributes('disabled')).toBeDefined()
  })

  it('starts URL assessment and navigates to assessment page', async () => {
    getVerificationState.mockResolvedValue({
      currentStep: 4,
      titleApproved: true,
      titleText: 'CPSU Security Checker',
      canAccessReady: true,
      scanChoice: 'url',
      targetUrl: 'https://app.example.com',
      zipPayload: '',
      declaredByName: 'Juan Dela Cruz',
      declaredAt: 'Dec 27, 2026',
    })
    beginUrlAssessment.mockResolvedValue({ id: 42, status: 'queued' })

    const wrapper = mount(ReadyToScanPage)
    await flushPromises()

    const startBtn = wrapper.findAll('button').find((b) => b.text().includes('Start Assessment'))
    expect(startBtn.attributes('disabled')).toBeUndefined()
    await startBtn.trigger('click')
    await flushPromises()

    expect(push).toHaveBeenCalledWith({ name: 'student-assessment', params: { id: 42 } })
  })
})
