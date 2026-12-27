import * as adminApi from '@/api/admin'
import * as facultyApi from '@/api/faculty'
import { formatDateTime } from '@/utils/dates'

const ACTION_LABELS = Object.freeze({
  login_success: 'Signed in',
  login_failed: 'Failed sign-in',
  logout: 'Signed out',
  password_changed: 'Password changed',
  password_change_failed: 'Failed password change',
  totp_enabled: 'Two-factor enabled',
  totp_confirm_failed: 'Failed two-factor setup',
  admin_created: 'Administrator created',
})

function formatAction(action) {
  return ACTION_LABELS[action] || action.replaceAll('_', ' ')
}

function formatTarget(item) {
  if (!item.target_type) return '—'
  return item.target_id ? `${item.target_type} #${item.target_id}` : item.target_type
}

export async function getDashboardSummary() {
  const data = await adminApi.fetchDashboardSummary()
  return {
    totalGroups: data.total_groups,
    totalFaculty: data.total_faculty,
    activeAccounts: data.active_accounts,
    deactivatedAccounts: data.deactivated_accounts,
    groupsWithoutAdviser: data.groups_without_adviser,
    pendingTitles: data.pending_titles ?? 0,
  }
}

export async function getFacultyDashboardSummary() {
  const data = await facultyApi.fetchFacultyDashboardSummary()
  return {
    adviseeGroups: data.advisee_groups,
    pendingTitles: data.pending_titles,
    approvedTitles: data.approved_titles,
    returnedTitles: data.returned_titles,
  }
}

export async function getDashboardActivity() {
  const data = await adminApi.fetchDashboardActivity()
  return (data.items || []).map((item) => ({
    id: item.id,
    time: formatDateTime(item.created_at),
    action: formatAction(item.action),
    actor: item.actor_name || 'System',
    target: formatTarget(item),
  }))
}
