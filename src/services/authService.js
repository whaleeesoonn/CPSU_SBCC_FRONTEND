import * as authApi from '@/api/auth'

// Turns API data into what the pages need. Pages never call Axios directly.

export function signInPortal(credentials) {
  return authApi.portalLogin(credentials)
}

export function signInAdmin(credentials) {
  return authApi.adminLogin(credentials)
}

export function signOut() {
  return authApi.logout()
}

export function updatePassword(passwords) {
  return authApi.changePassword(passwords)
}

export async function prepareTotpSetup() {
  const { secret, otpauth_uri: otpauthUri } = await authApi.startTotpSetup()
  return { secret, otpauthUri }
}

export function confirmTotpCode(code) {
  return authApi.confirmTotp(code)
}

export async function getGroupMembers() {
  const members = await authApi.fetchGroupMembers()
  return (members || []).map((m) => ({
    id: m.id,
    fullName: m.full_name,
    studentNumber: m.student_number,
  }))
}

export function chooseActiveMember(memberId) {
  return authApi.selectMember(memberId)
}
