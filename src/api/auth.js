import apiClient from './client'

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me')
  return response.data
}

export async function portalLogin({ role, username, password }) {
  const response = await apiClient.post('/auth/login', {
    role,
    username,
    password,
  })
  return response.data
}

export async function adminLogin({ username, password, code }) {
  const response = await apiClient.post('/auth/admin/login', {
    username,
    password,
    code: code || null,
  })
  return response.data
}

export async function logout() {
  await apiClient.post('/auth/logout')
}

export async function changePassword({ currentPassword, newPassword }) {
  const response = await apiClient.post('/auth/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
  })
  return response.data
}

export async function startTotpSetup() {
  const response = await apiClient.post('/auth/admin/totp/setup')
  return response.data
}

export async function confirmTotp(code) {
  const response = await apiClient.post('/auth/admin/totp/confirm', { code })
  return response.data
}

export async function fetchGroupMembers() {
  const response = await apiClient.get('/auth/members')
  return response.data
}

export async function selectMember(memberId) {
  const response = await apiClient.post('/auth/select-member', { member_id: memberId })
  return response.data
}
