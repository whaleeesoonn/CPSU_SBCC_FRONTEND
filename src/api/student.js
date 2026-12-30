import apiClient from './client'

export async function fetchStudentTitle() {
  const response = await apiClient.get('/student/title')
  return response.data
}

export async function submitStudentTitle(payload) {
  const response = await apiClient.post('/student/title', payload)
  return response.data
}

export async function fetchVerificationState() {
  const response = await apiClient.get('/student/verification')
  return response.data
}

export async function issueUrlToken(payload) {
  const response = await apiClient.post('/student/verification/url-token', payload)
  return response.data
}

export async function verifyUrl() {
  const response = await apiClient.post('/student/verification/verify-url')
  return response.data
}

export async function issueZipToken() {
  const response = await apiClient.post('/student/verification/zip-token')
  return response.data
}

export async function declareOwnership(confirmed) {
  const response = await apiClient.post('/student/verification/declare', { confirmed })
  return response.data
}

export async function startUrlAssessment() {
  const response = await apiClient.post('/student/assessments/url')
  return response.data
}

export async function startZipAssessment(file, onProgress) {
  const formData = new FormData()
  formData.append('file', file)
  const response = await apiClient.post('/student/assessments/zip', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress(event) {
      if (!onProgress || !event.total) return
      const pct = Math.min(100, Math.round((event.loaded / event.total) * 100))
      onProgress(pct)
    },
  })
  return response.data
}

export async function fetchAssessments(params = {}) {
  const response = await apiClient.get('/student/assessments', { params })
  return response.data
}

export async function fetchAssessment(assessmentId) {
  const response = await apiClient.get(`/student/assessments/${assessmentId}`)
  return response.data
}
