import { Injectable } from '@angular/core';
import { GoogleSignin } from '@nativescript/google-signin';
import { environment } from '../../environments/environment';

/** Thrown when the native Google flow can't run (not configured, cancelled, ...). */
export class GoogleSignInUnavailableError extends Error {}

/**
 * Wraps @nativescript/google-signin. Returns the Google ID token, which the
 * API exchanges at /auth/signin/google (same as the web Google button).
 */
@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  private configured = false;

  /** iOS needs its own OAuth client ID; Android only needs the web (server) client ID. */
  get isAvailable(): boolean {
    const { serverClientId, iosClientId } = environment.google;
    return __IOS__ ? !!iosClientId && !!serverClientId : !!serverClientId;
  }

  async getIdToken(): Promise<string | null> {
    if (!this.isAvailable) {
      throw new GoogleSignInUnavailableError('Google sign-up is not configured for this app yet.');
    }

    if (!this.configured) {
      await GoogleSignin.configure({
        serverClientId: environment.google.serverClientId,
        ...(__IOS__ ? { clientId: environment.google.iosClientId } : {}),
      });
      this.configured = true;
    }

    try {
      // Always show the account chooser so people can pick a different account.
      if (GoogleSignin.isSignedIn()) await GoogleSignin.signOut();
      const user = await GoogleSignin.signIn();
      return user?.idToken ?? null;
    } catch (error: any) {
      if (isCancellation(error)) return null;
      throw error;
    }
  }
}

function isCancellation(error: any): boolean {
  const text = `${error?.code ?? ''} ${error?.message ?? error ?? ''}`.toLowerCase();
  // iOS GIDSignInError.canceled (-5); Android status 12501 (SIGN_IN_CANCELLED).
  return text.includes('cancel') || text.includes('-5') || text.includes('12501');
}
