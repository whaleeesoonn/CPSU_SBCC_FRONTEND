import { createRouter, createWebHistory } from 'vue-router'

import AuthLayout from '@/layouts/AuthLayout.vue'
import AppLayout from '@/layouts/AppLayout.vue'
import AdminLoginPage from '@/pages/auth/AdminLoginPage.vue'
import AdminTotpSetupPage from '@/pages/auth/AdminTotpSetupPage.vue'
import ChangePasswordPage from '@/pages/auth/ChangePasswordPage.vue'
import LoginPage from '@/pages/auth/LoginPage.vue'
import FacultyDashboardPage from '@/pages/faculty/FacultyDashboardPage.vue'
import FacultyTitleApprovalsPage from '@/pages/faculty/FacultyTitleApprovalsPage.vue'
import AssessmentPage from '@/pages/student/AssessmentPage.vue'
import AssessmentsPage from '@/pages/student/AssessmentsPage.vue'
import ReadyToScanPage from '@/pages/student/ReadyToScanPage.vue'
import SelectMemberPage from '@/pages/student/SelectMemberPage.vue'
import StudentDashboardPage from '@/pages/student/StudentDashboardPage.vue'
import TitleRegistrationPage from '@/pages/student/TitleRegistrationPage.vue'
import VerificationPage from '@/pages/student/VerificationPage.vue'
import { useAuthStore } from '@/stores/auth'
import { ROLES } from '@/utils/roles'
import { decideNavigation } from './guards'

const routes = [
  {
    path: '/',
    component: AuthLayout,
    children: [
      { path: '', redirect: { name: 'login' } },
      {
        path: 'login',
        name: 'login',
        component: LoginPage,
        meta: { public: true, title: 'Sign in' },
      },
      {
        // Hidden administrator portal: no public link points here.
        path: 'admin-login',
        name: 'admin-login',
        component: AdminLoginPage,
        meta: { public: true, title: 'Administrator sign in' },
      },
      {
        path: 'change-password',
        name: 'change-password',
        component: ChangePasswordPage,
        meta: { title: 'Change password' },
      },
      {
        path: 'admin/totp-setup',
        name: 'admin-totp-setup',
        component: AdminTotpSetupPage,
        meta: { role: ROLES.ADMIN, title: 'Set up two-factor authentication' },
      },
      {
        path: 'select-member',
        name: 'select-member',
        component: SelectMemberPage,
        meta: { role: ROLES.STUDENT, title: 'Select member' },
      },
    ],
  },
  {
    path: '/',
    component: AppLayout,
    children: [
      {
        path: 'student/dashboard',
        name: 'student-dashboard',
        component: StudentDashboardPage,
        meta: { role: ROLES.STUDENT, title: 'Dashboard' },
      },
      {
        path: 'student/register',
        name: 'student-register-title',
        component: TitleRegistrationPage,
        meta: { role: ROLES.STUDENT, title: 'Register System' },
      },
      {
        path: 'student/verify',
        name: 'student-verification',
        component: VerificationPage,
        meta: { role: ROLES.STUDENT, title: 'Ownership Verification' },
      },
      {
        path: 'student/ready',
        name: 'student-ready',
        component: ReadyToScanPage,
        meta: { role: ROLES.STUDENT, title: 'Ready to Scan' },
      },
      {
        path: 'student/assessments',
        name: 'student-assessments',
        component: AssessmentsPage,
        meta: { role: ROLES.STUDENT, title: 'Assessments' },
      },
      {
        path: 'student/assessments/:id',
        name: 'student-assessment',
        component: AssessmentPage,
        meta: { role: ROLES.STUDENT, title: 'Assessment Results' },
      },
      {
        path: 'faculty/dashboard',
        name: 'faculty-dashboard',
        component: FacultyDashboardPage,
        meta: { role: ROLES.FACULTY, title: 'Dashboard' },
      },
      {
        path: 'faculty/titles',
        name: 'faculty-title-approvals',
        component: FacultyTitleApprovalsPage,
        meta: { role: ROLES.FACULTY, title: 'Title Approvals' },
      },
      {
        path: 'admin/dashboard',
        name: 'admin-dashboard',
        component: () => import('@/pages/admin/AdminDashboardPage.vue'),
        meta: { role: ROLES.ADMIN, title: 'Dashboard' },
      },
      {
        path: 'admin/student-groups',
        name: 'admin-student-groups',
        component: () => import('@/pages/admin/AdminStudentGroupsPage.vue'),
        meta: { role: ROLES.ADMIN, title: 'Student Groups' },
      },
      {
        path: 'admin/faculty',
        name: 'admin-faculty',
        component: () => import('@/pages/admin/AdminFacultyPage.vue'),
        meta: { role: ROLES.ADMIN, title: 'Faculty Accounts' },
      },
      {
        path: 'admin/titles',
        name: 'admin-titles',
        component: () => import('@/pages/admin/AdminTitlesPage.vue'),
        meta: { role: ROLES.ADMIN, title: 'Capstone Titles' },
      },
      {
        path: 'admin/baseline',
        name: 'admin-baseline',
        component: () => import('@/pages/admin/AdminBaselinePage.vue'),
        meta: { role: ROLES.ADMIN, title: 'Security Baseline' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: { name: 'login' } },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.hasLoaded) {
    await auth.loadCurrentUser()
  }
  return decideNavigation(to, auth.user)
})

export default router
