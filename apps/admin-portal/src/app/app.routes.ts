import { Route } from '@angular/router';
import { APP_ROUTES } from './shared/constants/routes';
import { authGuard } from './shared/guards/auth.guard';
import { unauthenticatedGuard } from './shared/guards/unauthenticated.guard';
import { securitySetupGuard } from './shared/guards/security-setup.guard';
import { Layout } from './layouts/layout';

export const appRoutes: Route[] = [
  {
    path: APP_ROUTES.LOGIN,
    canActivate: [unauthenticatedGuard],
    loadComponent: () =>
      import('./core/auth/pages/login-page/login.page').then((m) => m.LoginPage),
    title: 'Admin Login',
  },
  {
    path: APP_ROUTES.FORGOT_PASSWORD,
    canActivate: [unauthenticatedGuard],
    loadComponent: () =>
      import('./core/auth/pages/forgot-password-page/forgot-password.page').then(
        (m) => m.ForgotPasswordPage
      ),
    title: 'Forgot Password',
  },
  {
    path: APP_ROUTES.RESET_PASSWORD,
    canActivate: [unauthenticatedGuard],
    loadComponent: () =>
      import('./core/auth/pages/reset-password-page/reset-password.page').then(
        (m) => m.ResetPasswordPage
      ),
    title: 'Reset Password',
  },
  {
    path: APP_ROUTES.SECURITY_SETUP,
    canActivate: [authGuard],
    loadComponent: () =>
      import('./core/security-setup/security-setup.page').then((m) => m.SecuritySetupPage),
    title: 'Account Security Setup',
  },
  {
    path: '',
    canActivate: [authGuard, securitySetupGuard],
    component: Layout,
    children: [
      {
        path: APP_ROUTES.DASHBOARD,
        loadComponent: () =>
          import('./features/dashboard/pages/admin-dashboard-page/admin-dashboard.page').then(
            (m) => m.AdminDashboardPage
          ),
        title: 'Dashboard',
      },
      {
        path: APP_ROUTES.MENTOR_MANAGEMENT,
        loadComponent: () =>
          import('./features/mentor-management/pages/mentor-management-page/mentor-management.page').then(
            (m) => m.MentorManagementPage
          ),
        title: 'Mentor Management',
      },
      {
        path: APP_ROUTES.MENTEE_MANAGEMENT,
        loadComponent: () =>
          import('./features/mentee-management/pages/mentee-management-page/mentee-management.page').then(
            (m) => m.MenteeManagementPage
          ),
        title: 'Mentee Management',
      },
      {
        path: APP_ROUTES.SPECIAL_BADGES,
        loadComponent: () =>
          import('./features/special-badges/pages/special-badges-page/special-badges.page').then(
            (m) => m.SpecialBadgesPage
          ),
        title: 'Special Badges',
      },
      {
        path: APP_ROUTES.MENTOR_MANAGEMENT,
        loadComponent: () =>
          import('./features/mentor-management/pages/mentor-management-page/mentor-management.page').then(
            (m) => m.MentorManagementPage
          ),
        title: 'Mentor Management',
      },
      {
        path: APP_ROUTES.BOOKING_MANAGEMENT,
        loadComponent: () =>
          import('./features/booking-management/pages/booking-management-page/booking-management.page').then(
            (m) => m.BookingManagementPage
          ),
        title: 'Booking Management',
      },
      {
        path: APP_ROUTES.USER_INQUIRIES,
        loadComponent: () =>
          import('./features/user-inquiries/pages/user-inquiries-page/user-inquiries.page').then(
            (m) => m.UserInquiriesPage
          ),
        title: 'User Inquiries',
      },
      {
        path: APP_ROUTES.NOTIFICATIONS,
        loadComponent: () =>
          import('./features/notifications/pages/notifications-page/notifications.page').then(
            (m) => m.NotificationsPage
          ),
        title: 'Notifications & Announcements',
      },
      {
        path: APP_ROUTES.REPORTS,
        loadComponent: () =>
          import('./features/reports/pages/reports-page/reports.page').then(
            (m) => m.ReportsPage
          ),
        title: 'Reporting & Analytics',
      },
      {
        path: APP_ROUTES.ADMIN_ROLES,
        loadComponent: () =>
          import('./features/admin-roles/pages/admin-roles-page/admin-roles.page').then(
            (m) => m.AdminRolesPage
          ),
        title: 'Admin Roles & Permissions',
      },
      {
        path: APP_ROUTES.AUTHENTICATION_SETTINGS,
        loadComponent: () =>
          import('./features/authentication-settings/pages/authentication-settings-page/authentication-settings.page').then(
            (m) => m.AuthenticationSettingsPage
          ),
        title: 'Authentication Settings',
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: APP_ROUTES.DASHBOARD,
      },
    ],
  },
  {
    path: '**',
    redirectTo: APP_ROUTES.DASHBOARD,
  },
];
