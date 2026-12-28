import * as adminApi from '@/api/admin'
import { formatDateTime } from '@/utils/dates'

const SEVERITY_META = Object.freeze({
  critical: { label: 'Critical', variant: 'fail', weight: 10 },
  high: { label: 'High', variant: 'review', weight: 7 },
  medium: { label: 'Medium', variant: 'running', weight: 4 },
  low: { label: 'Low', variant: 'na', weight: 1 },
})

function mapControl(item) {
  const meta = SEVERITY_META[item.severity] || { label: item.severity, variant: 'na', weight: 0 }
  return {
    id: item.id,
    name: item.name,
    owaspCategory: item.owasp_category,
    severity: item.severity,
    severityLabel: meta.label,
    severityVariant: meta.variant,
    weight: item.weight,
    checkedBy: item.checked_by,
    description: item.description,
    isEnabled: item.is_enabled,
    inputType: item.input_type || '—',
    tools: item.tools?.length ? item.tools.join(', ') : '—',
    supportedLanguages: item.supported_languages?.length
      ? item.supported_languages.join(', ')
      : 'N/A (HTTP/TLS)',
    passPartialFailRule: item.pass_partial_fail_rule || '—',
    facultyConfirmRequired: item.faculty_confirm_required ? 'Yes' : 'No',
    scannerRules: item.rule_ids?.length ? item.rule_ids.join(', ') : 'No scanner rule yet',
    urlCheckLabel: item.url_check_label || 'No URL check',
    urlRuleIds: item.url_rule_ids?.length ? item.url_rule_ids.join(', ') : '',
    updatedByName: item.updated_by_name || 'System seed',
    updatedAt: formatDateTime(item.updated_at),
  }
}

export async function getBaselineControls({
  search = '',
  severity = '',
  enabled = '',
  checkedBy = '',
} = {}) {
  const params = {}
  if (search.trim()) params.search = search.trim()
  if (severity) params.severity = severity
  if (enabled !== '') params.enabled = enabled === 'true'
  if (checkedBy) params.checked_by = checkedBy

  const data = await adminApi.fetchBaselineControls(params)
  return {
    items: (data.items || []).map(mapControl),
    summary: {
      totalControls: data.summary?.total_controls ?? 0,
      enabledControls: data.summary?.enabled_controls ?? 0,
      totalEnabledWeight: data.summary?.total_enabled_weight ?? 0,
    },
  }
}

export async function saveBaselineControl(controlId, { severity, isEnabled, reason }) {
  const data = await adminApi.updateBaselineControl(controlId, {
    severity,
    is_enabled: isEnabled,
    reason: reason.trim(),
  })
  return mapControl(data)
}
