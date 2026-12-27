// Route guards are for usability only. The server checks the role on every API request (C03).
import { DASHBOARD_ROUTE_BY_ROLE, ROLES } from '@/utils/roles'

const SETUP_ROUTES = ['change-password', 'admin-totp-setup', 'select-member']

/** Where a signed-in user belongs right now: a required setup step or their dashboard. */
export function getHomeRoute(user) {
  if (user.must_change_password) return { name: 'change-password' }
  if (user.totp_setup_required) return { name: 'admin-totp-setup' }
  if (user.role === ROLES.STUDENT && !user.active_member_id) return { name: 'select-member' }

  const dashboard = DASHBOARD_ROUTE_BY_ROLE[user.role]
  return dashboard ? { name: dashboard } : { name: 'login' }
}

/** Returns true to allow the navigation, or a route to redirect to. Denies by default. */
export function decideNavigation(to, user) {
  if (to.meta.public) {
    return user ? getHomeRoute(user) : true
  }
  if (!user) return { name: 'login' }

  const home = getHomeRoute(user)
  if (SETUP_ROUTES.includes(home.name)) {
    return to.name === home.name ? true : home
  }
  if (to.meta.role && to.meta.role !== user.role) return home
  return true
}
