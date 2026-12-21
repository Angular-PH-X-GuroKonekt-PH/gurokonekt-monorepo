import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { NavItem } from './components/sidebar/sidebar.types';
import { APP_ROUTES } from '../shared/constants/routes';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, SidebarComponent, NavbarComponent],
  templateUrl: './layout.html',
})
export class Layout {
  protected readonly navItems: NavItem[] = [
    { label: 'Dashboard',                    route: APP_ROUTES.DASHBOARD,          icon: 'squares-2x2' },
    { label: 'Mentor Management',            route: APP_ROUTES.MENTOR_MANAGEMENT,  icon: 'academic-cap' },
    { label: 'Mentee Management',            route: APP_ROUTES.MENTEE_MANAGEMENT,  icon: 'users' },
    { label: 'Special Badges',               route: APP_ROUTES.SPECIAL_BADGES,     icon: 'verified-badge' },
    { label: 'Booking Management',           route: APP_ROUTES.BOOKING_MANAGEMENT, icon: 'calendar-days' },
    { label: 'User Inquiries',               route: APP_ROUTES.USER_INQUIRIES,     icon: 'mail' },
    { label: 'Notifications & Announcements',route: APP_ROUTES.NOTIFICATIONS,      icon: 'bell' },
    { label: 'Reporting & Analytics',        route: APP_ROUTES.REPORTS,            icon: 'chart-bar-square' },
    { label: 'Admin Roles & Permissions',    route: APP_ROUTES.ADMIN_ROLES,        icon: 'wrench-screwdriver' },
    { label: 'Authentication Settings',      route: APP_ROUTES.AUTHENTICATION_SETTINGS, icon: 'cog-6-tooth' },
    { label: 'System Settings',              route: '',                             icon: 'cog-6-tooth', disabled: true, badge: 'Phase 2' },
  ];
}
