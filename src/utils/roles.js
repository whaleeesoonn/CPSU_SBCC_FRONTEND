export const ROLES = Object.freeze({
  STUDENT: 'student',
  FACULTY: 'faculty',
  ADMIN: 'admin',
})

export const DASHBOARD_ROUTE_BY_ROLE = Object.freeze({
  [ROLES.STUDENT]: 'student-dashboard',
  [ROLES.FACULTY]: 'faculty-dashboard',
  [ROLES.ADMIN]: 'admin-dashboard',
})
