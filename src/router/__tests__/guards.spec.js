import { describe, expect, it } from 'vitest'

import { decideNavigation } from '../guards'

const student = { role: 'student', must_change_password: false, active_member_id: 1 }
const faculty = { role: 'faculty', must_change_password: false }
const admin = { role: 'admin', must_change_password: false }

const route = (name, meta = {}) => ({ name, meta })
const adminDashboard = route('admin-dashboard', { role: 'admin' })
const studentDashboard = route('student-dashboard', { role: 'student' })
const login = route('login', { public: true })

describe('decideNavigation', () => {
  it('sends signed-out users to login', () => {
    expect(decideNavigation(studentDashboard, null)).toEqual({ name: 'login' })
  })

  it('allows signed-out users on public pages', () => {
    expect(decideNavigation(login, null)).toBe(true)
  })

  it('allows a user on their own role page', () => {
    expect(decideNavigation(adminDashboard, admin)).toBe(true)
  })

  it('redirects a student away from admin pages', () => {
    expect(decideNavigation(adminDashboard, student)).toEqual({ name: 'student-dashboard' })
  })

  it('redirects faculty away from admin pages', () => {
    expect(decideNavigation(adminDashboard, faculty)).toEqual({ name: 'faculty-dashboard' })
  })

  it('forces a password change before anything else', () => {
    const newUser = { ...admin, must_change_password: true }
    expect(decideNavigation(adminDashboard, newUser)).toEqual({ name: 'change-password' })
  })

  it('makes an admin without two-factor set up finish that step', () => {
    const noTotp = { ...admin, totp_setup_required: true }
    expect(decideNavigation(adminDashboard, noTotp)).toEqual({ name: 'admin-totp-setup' })
    expect(decideNavigation(route('admin-totp-setup', { role: 'admin' }), noTotp)).toBe(true)
  })

  it('does not let a user skip the password change by opening another page', () => {
    const newUser = { ...admin, must_change_password: true, totp_setup_required: true }
    expect(decideNavigation(route('admin-totp-setup', { role: 'admin' }), newUser)).toEqual({
      name: 'change-password',
    })
  })

  it('makes a student select a member first', () => {
    const noMember = { ...student, active_member_id: null }
    expect(decideNavigation(studentDashboard, noMember)).toEqual({ name: 'select-member' })
  })

  it('sends signed-in users from login to their dashboard', () => {
    expect(decideNavigation(login, faculty)).toEqual({ name: 'faculty-dashboard' })
  })

  it('sends a user with an unknown role to login', () => {
    expect(decideNavigation(studentDashboard, { role: 'guest' })).toEqual({ name: 'login' })
  })
})
