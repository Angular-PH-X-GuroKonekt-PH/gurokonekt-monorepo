import { Injectable, signal } from '@angular/core';
import { ApplicationSettings } from '@nativescript/core';

/** Signed-in user, shaped like the web AuthResponse['user']. */
export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  status?: string;
  isProfileComplete?: boolean;
  isMentorProfileComplete?: boolean;
}

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
  refreshToken?: string;
}

interface LoginApiUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status?: string;
  isProfileComplete?: boolean;
  isMentorProfileComplete?: boolean;
}

interface LoginApiData {
  user?: LoginApiUser;
  session?: { access_token: string; refresh_token?: string };
  accessToken?: string;
  refreshToken?: string;
  auth?: Pick<LoginApiData, 'user' | 'session'>;
}

/**
 * Parses a login / Google sign-in response, accepting both the current session
 * payload and older token payloads (same rules as web AuthService.toAuthResponse).
 */
export function toAuthSession(response: unknown): AuthSession {
  const body = response as { statusCode?: number; message?: string; data?: LoginApiData } | undefined;
  const data = body?.data;
  const user = data?.user ?? data?.auth?.user;
  const session = data?.session ?? data?.auth?.session;
  const accessToken = session?.access_token ?? data?.accessToken;
  const refreshToken = session?.refresh_token ?? data?.refreshToken;

  if (!user || !accessToken) {
    throw { status: body?.statusCode || 500, message: body?.message || 'Login failed' };
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      fullName: `${user.firstName} ${user.lastName}`,
      role: user.role,
      status: user.status,
      isProfileComplete: user.isProfileComplete,
      isMentorProfileComplete: user.isMentorProfileComplete,
    },
    accessToken,
    refreshToken,
  };
}

const STORAGE_KEY = 'gk.auth.session';

/** The current session, persisted on the device so it survives app restarts. */
@Injectable({ providedIn: 'root' })
export class AuthSessionStore {
  readonly session = signal<AuthSession | null>(this.load());

  save(session: AuthSession): void {
    ApplicationSettings.setString(STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }

  clear(): void {
    ApplicationSettings.remove(STORAGE_KEY);
    this.session.set(null);
  }

  private load(): AuthSession | null {
    try {
      const raw = ApplicationSettings.getString(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  }
}
