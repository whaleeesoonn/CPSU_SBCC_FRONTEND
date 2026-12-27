const HTTP_TOO_MANY_REQUESTS = 429
const GENERIC_MESSAGE = 'Something went wrong. Please try again.'
const NETWORK_MESSAGE = 'Cannot reach the server. Check your connection and try again.'

/** A safe, readable message for any failed request. */
export function getErrorMessage(error) {
  if (!error.response) return NETWORK_MESSAGE
  const detail = error.response.data?.detail
  if (typeof detail === 'string' && detail) return detail
  if (error.response.status === HTTP_TOO_MANY_REQUESTS) return 'Too many attempts. Please wait.'
  return GENERIC_MESSAGE
}
