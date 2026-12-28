import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AdminBaselinePage from '../AdminBaselinePage.vue'
import { getBaselineControls, saveBaselineControl } from '@/services/baselineService'

vi.mock('@/services/baselineService', () => ({
  getBaselineControls: vi.fn(),
  saveBaselineControl: vi.fn(),
}))

const c01 = {
  id: 'C01',
  name: 'No SQL or command injection',
  owaspCategory: 'A05:2025 Injection',
  severity: 'critical',
  severityLabel: 'Critical',
  severityVariant: 'fail',
  weight: 10,
  checkedBy: 'Code',
  description: 'Use ORM or bound parameters.',
  isEnabled: true,
  inputType: 'ZIP',
  tools: 'Semgrep',
  supportedLanguages: 'JavaScript, Python, PHP',
  passPartialFailRule: 'Pass (1) if no findings.',
  facultyConfirmRequired: 'No',
  scannerRules: 'No scanner rule yet',
  urlCheckLabel: 'No URL check',
  urlRuleIds: '',
  updatedByName: 'System seed',
  updatedAt: 'Dec 27, 2026',
}

describe('AdminBaselinePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows summary, empty state, and error retry', async () => {
    getBaselineControls.mockRejectedValueOnce({ response: { data: { detail: 'Load failed.' } } })
    const wrapper = mount(AdminBaselinePage)
    await flushPromises()
    expect(wrapper.text()).toContain('Load failed.')

    getBaselineControls.mockResolvedValueOnce({
      items: [],
      summary: { totalControls: 17, enabledControls: 17, totalEnabledWeight: 83 },
    })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Retry')
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('17 / 17')
    expect(wrapper.text()).toContain('83')
    expect(wrapper.text()).toContain('No matching controls found.')
  })

  it('warns when disabling Critical/High, requires reason, and confirms before saving', async () => {
    getBaselineControls.mockResolvedValue({
      items: [c01],
      summary: { totalControls: 17, enabledControls: 17, totalEnabledWeight: 83 },
    })
    saveBaselineControl.mockResolvedValue({ ...c01, isEnabled: false })

    const wrapper = mount(AdminBaselinePage)
    await flushPromises()

    expect(wrapper.text()).toContain('Semgrep')
    expect(wrapper.text()).toContain('JavaScript, Python, PHP')
    expect(wrapper.text()).toContain('No scanner rule yet')
    expect(wrapper.text()).toContain('No URL check')

    await wrapper.find('input[type="checkbox"]').setValue(false)
    expect(wrapper.text()).toContain('disabling a Critical or High control')

    await wrapper.find('form.edit-box').trigger('submit')
    expect(wrapper.text()).toContain('Enter a short reason for this change.')
    expect(saveBaselineControl).not.toHaveBeenCalled()

    await wrapper.find('form.edit-box input[type="text"]').setValue('Testing disable flow')
    await wrapper.find('form.edit-box').trigger('submit')
    expect(wrapper.text()).toContain('Confirm baseline change')
    expect(saveBaselineControl).not.toHaveBeenCalled()

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Confirm change')
      .trigger('click')
    await flushPromises()

    expect(saveBaselineControl).toHaveBeenCalledWith('C01', {
      severity: 'critical',
      isEnabled: false,
      reason: 'Testing disable flow',
    })
  })
})
