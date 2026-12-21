import { Routes } from '@angular/router';
import { entryGuard, profileSetupGuard, signedInGuard, signedOutGuard } from './core/auth/auth.guards';
import { ManageAvailabilityComponent } from './features/availability/manage-availability.component';
import { ActivateAccountComponent } from './features/account/activate-account/activate-account.component';
import { LoginComponent } from './features/auth/login/login.component';
import { RegistrationConfirmationComponent } from './features/auth/register/confirmation/registration-confirmation.component';
import { RegistrationFormComponent } from './features/auth/register/registration-form/registration-form.component';
import { RoleSelectionComponent } from './features/auth/register/role-selection/role-selection.component';
import { BookingDetailsComponent } from './features/bookings/booking-details.component';
import { BookSessionComponent } from './features/mentors/book-session.component';
import { FindMentorsComponent } from './features/mentors/find-mentors.component';
import { MentorProfileComponent } from './features/mentors/mentor-profile.component';
import { MenteeSetupComponent } from './features/profile-setup/mentee-setup.component';
import { MentorSetupComponent } from './features/profile-setup/mentor-setup.component';
import { SecuritySetupComponent } from './features/security-setup/security-setup.component';
import { ShellComponent } from './features/shell/shell.component';
import { SettingsAchievementsComponent } from './features/settings/achievements-page.component';
import { EditProfileComponent } from './features/settings/edit-profile.component';
import { SettingsOverviewComponent } from './features/settings/overview.component';
import { PasskeysComponent } from './features/settings/passkeys.component';
import { SettingsHubComponent } from './features/settings/settings-hub.component';
import { SignInMethodsComponent } from './features/settings/sign-in-methods.component';
import { BookingsTabComponent, DashboardTabComponent } from './features/shell/tabs.component';

export const routes: Routes = [
  // App start: continue a saved session, else Login.
  { path: '', pathMatch: 'full', canActivate: [entryGuard], children: [] },

  // Signed out
  { path: 'login', component: LoginComponent, canActivate: [signedOutGuard] },
  { path: 'register', component: RoleSelectionComponent, canActivate: [signedOutGuard] },
  { path: 'register/mentee', component: RegistrationFormComponent, data: { role: 'mentee' }, canActivate: [signedOutGuard] },
  { path: 'register/mentor', component: RegistrationFormComponent, data: { role: 'mentor' }, canActivate: [signedOutGuard] },
  { path: 'register/:role/confirmation', component: RegistrationConfirmationComponent },

  // Signed in, before the dashboard (web order: security → activation → profile setup)
  { path: 'security-setup', component: SecuritySetupComponent, canActivate: [signedInGuard] },
  { path: 'activate-account', component: ActivateAccountComponent, canActivate: [signedInGuard] },
  { path: 'profile-setup/mentee', component: MenteeSetupComponent, canActivate: [profileSetupGuard] },
  { path: 'profile-setup/mentor', component: MentorSetupComponent, canActivate: [profileSetupGuard] },

  // Signed in: bottom-tab shell
  {
    path: 'home',
    component: ShellComponent,
    canActivate: [signedInGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardTabComponent },
      { path: 'find-mentors', component: FindMentorsComponent },
      { path: 'bookings', component: BookingsTabComponent },
      { path: 'availability', component: ManageAvailabilityComponent },
      { path: 'profile', component: SettingsHubComponent },
    ],
  },

  // Profile Settings sections (web /settings/*), pushed over the tabs
  { path: 'settings/overview', component: SettingsOverviewComponent, canActivate: [signedInGuard] },
  { path: 'settings/edit', component: EditProfileComponent, canActivate: [signedInGuard] },
  { path: 'settings/achievements', component: SettingsAchievementsComponent, canActivate: [signedInGuard] },
  { path: 'settings/sign-in-methods', component: SignInMethodsComponent, canActivate: [signedInGuard] },
  { path: 'settings/passkeys', component: PasskeysComponent, canActivate: [signedInGuard] },

  // Booking Details (both roles), pushed over the tabs
  { path: 'booking/:bookingId', component: BookingDetailsComponent, canActivate: [signedInGuard] },

  // Mentee: mentor profile and booking, pushed over the tabs (web mentor-profile/:id, book-session/:id)
  { path: 'mentor/:mentorId', component: MentorProfileComponent, canActivate: [signedInGuard] },
  { path: 'mentor/:mentorId/book', component: BookSessionComponent, canActivate: [signedInGuard] },

  { path: '**', redirectTo: '' },
];
