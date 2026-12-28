import * as studentApi from '@/api/student'
import { formatDateTime } from '@/utils/dates'

const VERDICT_VARIANTS = Object.freeze({
  Passed: 'pass',
  'Conditionally Passed': 'review',
  Failed: 'fail',
  'Scan Error': 'fail',
  Incomplete: 'na',
})

const OUTCOME_META = Object.freeze({
  pass: { label: 'Pass', variant: 'pass' },
  partial: { label: 'Partial', variant: 'review' },
  fail: { label: 'Fail', variant: 'fail' },
  not_applicable: { label: 'Not Applicable', variant: 'na' },
  not_checked: { label: 'Not Checked', variant: 'na' },
})

function mapAssessment(data) {
  return {
    id: data.id,
    status: data.status,
    progress: data.progress ?? 0,
    currentStage: data.current_stage || 'Queued',
    startedAt: data.started_at || null,
    queuePosition: data.queue_position ?? null,
    targetUrl: data.target_url || '',
    score: data.score,
    coverage: data.coverage,
    verdict: data.verdict || '',
    verdictVariant: VERDICT_VARIANTS[data.verdict] || 'running',
    errorMessage: data.error_message || '',
    createdAt: formatDateTime(data.created_at),
    completedAt: formatDateTime(data.completed_at),
    controlResults: (data.control_results || []).map((r) => ({
      controlId: r.control_id,
      controlName: r.control_name,
      severity: r.severity,
      weight: r.weight,
      result: r.result,
      resultMeta: OUTCOME_META[r.result] || { label: r.result, variant: 'na' },
      reason: r.reason,
    })),
    findings: (data.findings || []).map((f) => ({
      id: f.id,
      controlId: f.control_id,
      tool: f.tool,
      ruleId: f.rule_id,
      location: f.location,
      severity: f.severity,
      evidence: f.evidence,
    })),
  }
}

export async function beginUrlAssessment() {
  return mapAssessment(await studentApi.startUrlAssessment())
}

export async function getAssessmentDetail(assessmentId) {
  return mapAssessment(await studentApi.fetchAssessment(assessmentId))
}

export async function getAssessmentsList({ page = 1, pageSize = 20 } = {}) {
  const data = await studentApi.fetchAssessments({ page, page_size: pageSize })
  return {
    items: (data.items || []).map(mapAssessment),
    total: data.total ?? 0,
    page: data.page ?? page,
    pageSize: data.page_size ?? pageSize,
    hasActiveScan: Boolean(data.has_active_scan),
  }
}
