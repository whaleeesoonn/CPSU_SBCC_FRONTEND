import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import ScanProgress from '@/components/common/ScanProgress.vue'
import { validateZipFile } from '@/services/assessmentService'
import { formatDateTime } from '@/utils/dates'

describe('validateZipFile', () => {
  it('rejects missing, non-zip, empty, and oversized files', () => {
    expect(validateZipFile(null)).toContain('Select')
    expect(validateZipFile({ name: 'app.tar.gz', size: 100 })).toContain('.zip')
    expect(validateZipFile({ name: 'empty.zip', size: 0 })).toContain('empty')
    expect(validateZipFile({ name: 'huge.zip', size: 100 * 1024 * 1024 })).toBe('')
    expect(validateZipFile({ name: 'huge.zip', size: 100 * 1024 * 1024 + 1 })).toBe(
      'ZIP must be 100 MB or smaller. Remove node_modules, vendor and build folders.',
    )
    expect(validateZipFile({ name: 'project.zip', size: 1024 })).toBe('')
  })
})

describe('ScanProgress ZIP stages', () => {
  it('renders ZIP scan stages and progressbar attributes', () => {
    const wrapper = mount(ScanProgress, {
      props: {
        progress: 65,
        currentStage: 'Running Semgrep',
        status: 'running',
        targetUrl: '',
      },
    })
    expect(wrapper.text()).toContain('ZIP code scan progress')
    expect(wrapper.text()).toContain('Running Semgrep')
    const bar = wrapper.find('[role="progressbar"]')
    expect(bar.exists()).toBe(true)
    expect(bar.attributes('aria-valuenow')).toBe('65')
  })
})

describe('formatDateTime', () => {
  it('formats UTC ISO timestamp in Philippine time (Asia/Manila)', () => {
    expect(formatDateTime('2026-12-29T00:00:00Z')).toContain('8:00 AM PHT')
  })
})
