import * as studentApi from '@/api/student'
import { formatDateTime } from '@/utils/dates'

function mapVerificationState(data) {
  return {
    currentStep: data.current_step ?? 1,
    titleApproved: data.title_approved,
    titleText: data.title_text || '',
    canAccessAuthorization: Boolean(data.can_access_authorization),
    canAccessReady: Boolean(data.can_access_ready),
    scanChoice: data.scan_choice || '',
    isLocalhost: data.is_localhost,
    targetUrl: data.target_url || '',
    urlToken: data.url_token || '',
    urlVerified: data.url_verified,
    urlVerifiedAt: formatDateTime(data.url_verified_at),
    urlExpiresAt: formatDateTime(data.url_expires_at),
    zipPayload: data.zip_payload
      ? JSON.stringify(
          { group_id: data.zip_payload.group_id, token: data.zip_payload.token },
          null,
          2,
        )
      : '',
    zipUsed: data.zip_used,
    zipExpiresAt: formatDateTime(data.zip_expires_at),
    declaredOwnership: data.declared_ownership,
    declaredByName: data.declared_by_name || '',
    declaredAt: formatDateTime(data.declared_at),
  }
}

export async function getVerificationState() {
  return mapVerificationState(await studentApi.fetchVerificationState())
}

export async function saveUrlTarget({ targetUrl, isLocalhost }) {
  return mapVerificationState(
    await studentApi.issueUrlToken({
      target_url: isLocalhost ? null : targetUrl.trim(),
      is_localhost: isLocalhost,
    }),
  )
}

export async function checkUrlVerification() {
  return mapVerificationState(await studentApi.verifyUrl())
}

export async function generateZipToken() {
  return mapVerificationState(await studentApi.issueZipToken())
}

export async function submitOwnershipDeclaration(confirmed) {
  return mapVerificationState(await studentApi.declareOwnership(confirmed))
}
