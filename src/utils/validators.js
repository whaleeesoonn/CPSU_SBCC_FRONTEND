// Keep these in step with the server rules in backend/app/auth/passwords.py.
export const MIN_PASSWORD_LENGTH = 12
export const MAX_PASSWORD_LENGTH = 128

const SIX_DIGITS = /^\d{6}$/

export function isSixDigitCode(value) {
  return SIX_DIGITS.test(value)
}
