import apiClient from './client'

export async function fetchStudentTitle() {
  const response = await apiClient.get('/student/title')
  return response.data
}

export async function submitStudentTitle(payload) {
  const response = await apiClient.post('/student/title', payload)
  return response.data
}
