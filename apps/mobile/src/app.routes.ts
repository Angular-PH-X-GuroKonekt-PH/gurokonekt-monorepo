import { Routes } from '@angular/router';
import { RoleSelectionComponent } from './features/auth/register/role-selection/role-selection.component';
import { RegistrationFormComponent } from './features/auth/register/registration-form/registration-form.component';
import { RegistrationConfirmationComponent } from './features/auth/register/confirmation/registration-confirmation.component';

export const routes: Routes = [
  // Registration is the first flow on mobile; redirect to login once it exists.
  { path: '', redirectTo: '/register', pathMatch: 'full' },
  { path: 'register', component: RoleSelectionComponent },
  { path: 'register/mentee', component: RegistrationFormComponent, data: { role: 'mentee' } },
  { path: 'register/mentor', component: RegistrationFormComponent, data: { role: 'mentor' } },
  { path: 'register/:role/confirmation', component: RegistrationConfirmationComponent },
  { path: '**', redirectTo: '/register' },
];
