import {
  BookCheck,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from '@lucide/vue'

import { ROLES } from '@/utils/roles'

// Sidebar links per role. Only pages that exist are listed; later phases add more.
export const NAVIGATION_BY_ROLE = Object.freeze({
  [ROLES.STUDENT]: [
    {
      group: 'Main',
      items: [
        { label: 'Dashboard', to: 'student-dashboard', icon: LayoutDashboard },
        { label: 'Register System', to: 'student-register-title', icon: BookOpen },
        { label: 'Verification', to: 'student-verification', icon: ShieldCheck },
        { label: 'Assessments', to: 'student-assessments', icon: ClipboardCheck },
      ],
    },
  ],
  [ROLES.FACULTY]: [
    {
      group: 'Main',
      items: [
        { label: 'Dashboard', to: 'faculty-dashboard', icon: LayoutDashboard },
        { label: 'Title Approvals', to: 'faculty-title-approvals', icon: BookCheck },
      ],
    },
  ],
  [ROLES.ADMIN]: [
    {
      group: 'Admin',
      items: [
        { label: 'Dashboard', to: 'admin-dashboard', icon: LayoutDashboard },
        { label: 'Student Groups', to: 'admin-student-groups', icon: Users },
        { label: 'Faculty Accounts', to: 'admin-faculty', icon: GraduationCap },
        { label: 'Titles', to: 'admin-titles', icon: BookOpen },
        { label: 'Baseline', to: 'admin-baseline', icon: ShieldCheck },
      ],
    },
  ],
})
