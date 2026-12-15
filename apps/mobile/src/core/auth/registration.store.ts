import { Injectable, signal } from '@angular/core';
import { ApplicationSettings } from '@nativescript/core';
import type { GoogleRegistrationContext } from './auth-api.service';

export type RegistrationRole = 'mentee' | 'mentor';

const GOOGLE_CONTEXT_KEY = 'google_registration';
const LAST_EMAIL_KEY = 'last_registered_email';

/**
 * Registration state shared across the role, form and confirmation screens.
 * The web app keeps this in NGXS + sessionStorage; one flow doesn't need a
 * store library, so signals + ApplicationSettings cover it here.
 */
@Injectable({ providedIn: 'root' })
export class RegistrationStore {
  readonly selectedRole = signal<RegistrationRole | null>(null);
  readonly googleRegistration = signal<GoogleRegistrationContext | null>(this.readGoogleContext());
  readonly lastRegisteredEmail = signal<string>(ApplicationSettings.getString(LAST_EMAIL_KEY, ''));

  startGoogleRegistration(context: GoogleRegistrationContext): void {
    this.googleRegistration.set(context);
    ApplicationSettings.setString(GOOGLE_CONTEXT_KEY, JSON.stringify(context));
  }

  clearGoogleRegistration(): void {
    this.googleRegistration.set(null);
    ApplicationSettings.remove(GOOGLE_CONTEXT_KEY);
  }

  setLastRegisteredEmail(email: string): void {
    this.lastRegisteredEmail.set(email);
    ApplicationSettings.setString(LAST_EMAIL_KEY, email);
  }

  private readGoogleContext(): GoogleRegistrationContext | null {
    const raw = ApplicationSettings.getString(GOOGLE_CONTEXT_KEY, '');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as GoogleRegistrationContext;
    } catch {
      ApplicationSettings.remove(GOOGLE_CONTEXT_KEY);
      return null;
    }
  }
}
