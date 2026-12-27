import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import TitleRegistrationPage from '../TitleRegistrationPage.vue'
import { getStudentTitle, saveStudentTitle } from '@/services/titleService'

vi.mock('@/services/titleService', () => ({
  getStudentTitle: vi.fn(),
  saveStudentTitle: vi.fn(),
}))

describe('TitleRegistrationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('blocks submission when no adviser is assigned', async () => {
    getStudentTitle.mockResolvedValue({
      adviserName: null,
      canSubmit: false,
      title: null,
      similarityWarning: '',
    })

    const wrapper = mount(TitleRegistrationPage)
    await flushPromises()

    expect(wrapper.text()).toContain('An adviser must be assigned')
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('validates empty fields, prevents double-click, and shows similarity warning', async () => {
    getStudentTitle.mockResolvedValue({
      adviserName: 'Prof. Santos',
      canSubmit: true,
      title: null,
      similarityWarning: '',
    })
    const wrapper = mount(TitleRegistrationPage)
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    expect(wrapper.text()).toContain('Enter your capstone title.')
    expect(wrapper.text()).toContain('Enter a short description.')
    expect(saveStudentTitle).not.toHaveBeenCalled()

    let resolveSave
    saveStudentTitle.mockReturnValue(new Promise((resolve) => (resolveSave = resolve)))
    await wrapper.find('input').setValue('CPSU Security Checker')
    await wrapper.find('textarea').setValue('Checks capstone projects.')
    await wrapper.find('form').trigger('submit')
    await wrapper.find('form').trigger('submit')
    expect(saveStudentTitle).toHaveBeenCalledTimes(1)

    resolveSave({
      adviserName: 'Prof. Santos',
      canSubmit: false,
      similarityWarning: 'A similar or duplicate title already exists in the system.',
      title: {
        id: 1,
        title: 'CPSU Security Checker',
        description: 'Checks capstone projects.',
        status: 'pending',
        statusMeta: { label: 'Pending', variant: 'review' },
        facultyRemarks: null,
        submittedByName: 'Juan Dela Cruz',
        submittedAt: 'Dec 26, 2026',
        decidedAt: '—',
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('Pending')
    expect(wrapper.text()).toContain('A similar or duplicate title already exists')
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('allows editing and resubmitting when status is returned', async () => {
    getStudentTitle.mockResolvedValue({
      adviserName: 'Prof. Santos',
      canSubmit: true,
      similarityWarning: '',
      title: {
        id: 1,
        title: 'Old Title',
        description: 'Old Desc',
        status: 'returned',
        statusMeta: { label: 'Returned', variant: 'fail' },
        facultyRemarks: 'Clarify scope.',
        submittedByName: 'Juan Dela Cruz',
        submittedAt: 'Dec 26, 2026',
        decidedAt: 'Dec 26, 2026',
      },
    })

    const wrapper = mount(TitleRegistrationPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Clarify scope.')
    expect(wrapper.find('button[type="submit"]').text()).toBe('Resubmit title')
  })
})
