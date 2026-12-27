import * as adminApi from '@/api/admin'
import { formatDateTime } from '@/utils/dates'

function mapFaculty(item) {
  return {
    id: item.id,
    facultyId: item.faculty_id,
    fullName: item.full_name,
    isActive: item.is_active,
    mustChangePassword: item.must_change_password,
    createdAt: formatDateTime(item.created_at),
  }
}

export async function getFacultyList({ search = '', page = 1, pageSize = 20 } = {}) {
  const data = await adminApi.fetchFacultyList({ search: search.trim(), page, page_size: pageSize })
  return {
    items: (data.items || []).map(mapFaculty),
    total: data.total,
    page: data.page,
    pageSize: data.page_size,
  }
}

export async function addFaculty({ facultyId, fullName }) {
  const data = await adminApi.createFaculty({
    faculty_id: facultyId.trim(),
    full_name: fullName.trim(),
  })
  return {
    faculty: mapFaculty(data.faculty),
    temporaryPassword: data.temporary_password,
  }
}

export async function editFaculty(userId, { fullName, isActive }) {
  const payload = {}
  if (fullName !== undefined) payload.full_name = fullName.trim()
  if (isActive !== undefined) payload.is_active = isActive
  const data = await adminApi.updateFaculty(userId, payload)
  return mapFaculty(data)
}

export async function resetFacultyPassword(userId) {
  const data = await adminApi.resetFacultyPassword(userId)
  return {
    faculty: mapFaculty(data.faculty),
    temporaryPassword: data.temporary_password,
  }
}
