import apiClient from './client'

export async function fetchDashboardSummary() {
  const response = await apiClient.get('/admin/dashboard/summary')
  return response.data
}

export async function fetchDashboardActivity() {
  const response = await apiClient.get('/admin/dashboard/activity')
  return response.data
}

export async function fetchFacultyList(params) {
  const response = await apiClient.get('/admin/faculty', { params })
  return response.data
}

export async function createFaculty(payload) {
  const response = await apiClient.post('/admin/faculty', payload)
  return response.data
}

export async function updateFaculty(userId, payload) {
  const response = await apiClient.patch(`/admin/faculty/${userId}`, payload)
  return response.data
}

export async function resetFacultyPassword(userId) {
  const response = await apiClient.post(`/admin/faculty/${userId}/reset-password`)
  return response.data
}

export async function fetchGroups(params) {
  const response = await apiClient.get('/admin/groups', { params })
  return response.data
}

export async function createGroup(payload) {
  const response = await apiClient.post('/admin/groups', payload)
  return response.data
}

export async function updateGroup(groupId, payload) {
  const response = await apiClient.patch(`/admin/groups/${groupId}`, payload)
  return response.data
}

export async function resetGroupPassword(groupId) {
  const response = await apiClient.post(`/admin/groups/${groupId}/reset-password`)
  return response.data
}

export async function fetchAdminTitles(params) {
  const response = await apiClient.get('/admin/titles', { params })
  return response.data
}

export async function reassignGroupAdviser(groupId, adviserId) {
  await apiClient.patch(`/admin/groups/${groupId}/adviser`, { adviser_id: adviserId })
}

export async function fetchBaselineControls(params) {
  const response = await apiClient.get('/admin/baseline', { params })
  return response.data
}

export async function updateBaselineControl(controlId, payload) {
  const response = await apiClient.patch(`/admin/baseline/${controlId}`, payload)
  return response.data
}
