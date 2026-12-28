import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import VerificationPage from '../VerificationPage.vue'
import {
  checkUrlVerification,
  generateZipToken,
  getVerificationState,
  saveUrlTarget,
  submitOwnershipDeclaration,
} from '@/services/verificationService'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/services/verificationService', () => ({
  getVerificationState: vi.fn(),
  saveUrlTarget: vi.fn(),
  checkUrlVerification: vi.fn(),
  generateZipToken: vi.fn(),
  submitOwnershipDeclaration: vi.fn(),
}))

const approvedBase = {
  currentStep: 2,
  titleApproved: true,
  titleText: 'Test System',
  canAccessAuthorization: false,
  canAccessReady: false,
  scanChoice: '',
  isLocalhost: false,
  targetUrl: '',
  urlToken: '',
  urlVerified: false,
  urlVerifiedAt: '—',
  urlExpiresAt: '—',
  zipPayload: '',
  zipUsed: false,
  zipExpiresAt: '—',
  declaredOwnership: false,
  declaredByName: '',
  declaredAt: '—',
}

describe('VerificationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('blocks verification when title is not approved', async () => {
    getVerificationState.mockResolvedValue({
      ...approvedBase,
      currentStep: 1,
      titleApproved: false,
    })
    const wrapper = mount(VerificationPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Title approval required')
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('locks Authorization until Verification completes, then advances through Ready to Scan', async () => {
    getVerificationState.mockResolvedValue(approvedBase)
    const wrapper = mount(VerificationPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Step 2 of 4')
    expect(wrapper.text()).toContain(
      'Complete URL verification or choose "Not deployed (ZIP only)"',
    )

    saveUrlTarget.mockResolvedValue({
      ...approvedBase,
      targetUrl: 'https://capstone.example.com',
      urlToken: 'url-secret-123',
      urlExpiresAt: 'Dec 28, 2026',
    })
    await wrapper.find('input[type="text"]').setValue('https://capstone.example.com')
    await wrapper.findAll('form')[0].trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('url-secret-123')

    checkUrlVerification.mockResolvedValue({
      ...approvedBase,
      currentStep: 3,
      canAccessAuthorization: true,
      scanChoice: 'url',
      targetUrl: 'https://capstone.example.com',
      urlToken: 'url-secret-123',
      urlVerified: true,
      urlExpiresAt: 'Dec 28, 2026',
    })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Verify URL')
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Step 3 of 4')

    generateZipToken.mockResolvedValue({
      ...approvedBase,
      currentStep: 3,
      canAccessAuthorization: true,
      scanChoice: 'url',
      targetUrl: 'https://capstone.example.com',
      urlToken: 'url-secret-123',
      urlVerified: true,
      zipPayload: '{\n  "group_id": "grp-01",\n  "token": "zip-secret"\n}',
      zipExpiresAt: 'Dec 28, 2026',
    })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Generate ZIP token')
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('zip-secret')

    submitOwnershipDeclaration.mockResolvedValue({
      ...approvedBase,
      currentStep: 4,
      canAccessAuthorization: true,
      canAccessReady: true,
      scanChoice: 'url',
      declaredOwnership: true,
      declaredByName: 'Juan Dela Cruz',
      declaredAt: 'Dec 27, 2026',
    })
    await wrapper.findAll('form')[1].find('input[type="checkbox"]').setValue(true)
    await wrapper.findAll('form')[1].trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Step 4 of 4')
    expect(wrapper.text()).toContain('Juan Dela Cruz')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Continue to Ready to Scan')
      .trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'student-ready' })
  })
})
