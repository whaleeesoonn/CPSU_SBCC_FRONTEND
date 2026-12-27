import * as adminApi from '@/api/admin'
import { formatDateTime } from '@/utils/dates'

function mapGroup(item) {
  return {
    id: item.id,
    groupId: item.group_id,
    groupName: item.group_name,
    adviserId: item.adviser_id,
    adviserName: item.adviser_name || 'Unassigned',
    isActive: item.is_active,
    mustChangePassword: item.must_change_password,
    members: (item.members || []).map((m) => ({
      id: m.id,
      fullName: m.full_name,
      studentNumber: m.student_number,
    })),
    createdAt: formatDateTime(item.created_at),
  }
}

export async function getGroupList({ search = '', page = 1, pageSize = 20 } = {}) {
  const data = await adminApi.fetchGroups({ search: search.trim(), page, page_size: pageSize })
  return {
    items: (data.items || []).map(mapGroup),
    total: data.total,
    page: data.page,
    pageSize: data.page_size,
  }
}

export async function getActiveFacultyOptions() {
  const data = await adminApi.fetchFacultyList({ page: 1, page_size: 100 })
  return (data.items || [])
    .filter((f) => f.is_active)
    .map((f) => ({ id: f.id, label: `${f.full_name} (${f.faculty_id})` }))
}

export async function addGroup({ groupId, groupName, adviserId, members }) {
  const data = await adminApi.createGroup({
    group_id: groupId.trim(),
    group_name: groupName.trim(),
    adviser_id: adviserId || null,
    members: members.map((m) => ({
      full_name: m.fullName.trim(),
      student_number: m.studentNumber.trim(),
    })),
  })
  return {
    group: mapGroup(data.group),
    temporaryPassword: data.temporary_password,
  }
}

export async function editGroup(id, { groupName, adviserId, clearAdviser, isActive, members }) {
  const payload = {}
  if (groupName !== undefined) payload.group_name = groupName.trim()
  if (clearAdviser) {
    payload.clear_adviser = true
  } else if (adviserId !== undefined) {
    payload.adviser_id = adviserId || null
  }
  if (isActive !== undefined) payload.is_active = isActive
  if (members !== undefined) {
    payload.members = members.map((m) => ({
      full_name: m.fullName.trim(),
      student_number: m.studentNumber.trim(),
    }))
  }
  const data = await adminApi.updateGroup(id, payload)
  return mapGroup(data)
}

export async function resetGroupPassword(id) {
  const data = await adminApi.resetGroupPassword(id)
  return {
    group: mapGroup(data.group),
    temporaryPassword: data.temporary_password,
  }
}
