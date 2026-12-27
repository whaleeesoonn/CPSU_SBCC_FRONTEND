import apiClient from './client'

export async function fetchFacultyTitles(status) {
  const params = status ? { status } : {}
  const response = await apiClient.get('/faculty/titles', { params })
  return response.data
}

export async function approveFacultyTitle(titleId, remarks = null) {
  const response = await apiClient.post(`/faculty/titles/${titleId}/approve`, { remarks })
  return response.data
}

export async function returnFacultyTitle(titleId, remarks) {
  const response = await apiClient.post(`/faculty/titles/${titleId}/return`, { remarks })
  return response.data
}

export async function fetchFacultyDashboardSummary() {
  const response = await apiClient.get('/faculty/dashboard/summary')
  return response.data
}
