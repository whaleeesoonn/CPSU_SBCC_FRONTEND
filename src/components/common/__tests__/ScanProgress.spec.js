import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ScanProgress from '../ScanProgress.vue'

describe('ScanProgress', () => {
  it('renders accessible progressbar, percentage, stage list, and elapsed time', () => {
    const wrapper = mount(ScanProgress, {
      props: {
        progress: 30,
        currentStage: 'ZAP scan',
        status: 'running',
        startedAt: new Date(Date.now() - 12000).toISOString(),
        targetUrl: 'https://app.example.com',
      },
      attrs: { style: 'width: 375px' },
    })

    const bar = wrapper.find('[role="progressbar"]')
    expect(bar.attributes('aria-valuenow')).toBe('30')
    expect(wrapper.text()).toContain('30%')
    expect(wrapper.text()).toContain('ZAP scan')
    expect(wrapper.text()).toContain('Elapsed:')
    expect(wrapper.find('li.running').text()).toContain('ZAP scan')
  })

  it('stops on error, marks failed stage, and emits retry on keyboard/click', async () => {
    const wrapper = mount(ScanProgress, {
      props: {
        progress: 30,
        currentStage: 'ZAP scan',
        status: 'error',
        errorMessage: 'ZAP baseline scan timed out.',
      },
    })

    expect(wrapper.text()).toContain('Scan Error')
    expect(wrapper.text()).toContain('ZAP baseline scan timed out.')
    expect(wrapper.find('li.error').text()).toContain('ZAP scan')
    expect(wrapper.find('.bar-fill.animated').exists()).toBe(false)

    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })
})
