import * as adminApi from '@/api/admin'
import * as facultyApi from '@/api/faculty'
import * as studentApi from '@/api/student'
import { formatDateTime } from '@/utils/dates'

const STATUS_META = Object.freeze({
  pending: { label: 'Pending', variant: 'review' },
  approved: { label: 'Approved', variant: 'pass' },
  returned: { label: 'Returned', variant: 'fail' },
})

export function formatTitleStatus(status) {
  return STATUS_META[status] || { label: status, variant: 'na' }
}

function mapStudentTitleState(data) {
  const title = data.title
    ? {
        id: data.title.id,
        title: data.title.title,
        description: data.title.description,
        status: data.title.status,
        statusMeta: formatTitleStatus(data.title.status),
        facultyRemarks: data.title.faculty_remarks,
        submittedByName: data.title.submitted_by_name,
        submittedAt: formatDateTime(data.title.submitted_at),
        decidedAt: formatDateTime(data.title.decided_at),
      }
    : null

  return {
    adviserName: data.adviser_name,
    canSubmit: data.can_submit,
    title,
    similarityWarning: data.similarity_warning || '',
  }
}

export async function getStudentTitle() {
  const data = await studentApi.fetchStudentTitle()
  return mapStudentTitleState(data)
}

export async function saveStudentTitle({ title, description }) {
  const data = await studentApi.submitStudentTitle({
    title: title.trim(),
    description: description.trim(),
  })
  return mapStudentTitleState(data)
}

function mapFacultyTitle(item) {
  return {
    id: item.id,
    groupId: item.group_id,
    groupName: item.group_name,
    members: (item.members || []).map((m) => ({
      fullName: m.full_name,
      studentNumber: m.student_number,
    })),
    title: item.title,
    description: item.description,
    status: item.status,
    statusMeta: formatTitleStatus(item.status),
    facultyRemarks: item.faculty_remarks,
    submittedByName: item.submitted_by_name,
    submittedAt: formatDateTime(item.submitted_at),
    decidedAt: formatDateTime(item.decided_at),
    similarityWarning: item.similarity_warning || '',
  }
}

export async function getFacultyTitles(status = '') {
  const data = await facultyApi.fetchFacultyTitles(status || undefined)
  return (data.items || []).map(mapFacultyTitle)
}

export async function approveTitle(titleId, remarks) {
  const data = await facultyApi.approveFacultyTitle(titleId, remarks?.trim() || null)
  return mapFacultyTitle(data)
}

export async function returnTitle(titleId, remarks) {
  const data = await facultyApi.returnFacultyTitle(titleId, remarks.trim())
  return mapFacultyTitle(data)
}

export async function getAdminTitles({
  search = '',
  status = '',
  adviserId = '',
  page = 1,
  pageSize = 20,
} = {}) {
  const params = { search: search.trim(), page, page_size: pageSize }
  if (status) params.status = status
  if (adviserId) params.adviser_id = Number(adviserId)

  const data = await adminApi.fetchAdminTitles(params)
  return {
    items: (data.items || []).map((item) => ({
      id: item.id,
      groupId: item.group_id,
      groupCode: item.group_code,
      groupName: item.group_name,
      adviserId: item.adviser_id ? String(item.adviser_id) : '',
      adviserName: item.adviser_name || 'Unassigned',
      title: item.title,
      status: item.status,
      statusMeta: formatTitleStatus(item.status),
      submittedAt: formatDateTime(item.submitted_at),
    })),
    total: data.total,
    page: data.page,
    pageSize: data.page_size,
  }
}

export async function updateGroupAdviser(groupId, adviserId) {
  await adminApi.reassignGroupAdviser(groupId, adviserId ? Number(adviserId) : null)
}
