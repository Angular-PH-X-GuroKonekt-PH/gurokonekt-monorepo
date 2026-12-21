import { Injectable, inject } from '@angular/core';
import { RouterExtensions } from '@nativescript/angular';
import { API_ENDPOINTS, ApiClient, ApiResponse, isApiError } from '../api/api-client';
import { SecuritySetupService } from '../security-setup/security-setup.service';
import { AuthSession, AuthSessionStore, AuthUser } from './auth-session';
import { requiresProfileSetup } from './profile-completion';

interface SessionApiData {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isProfileComplete: boolean;
  isMentorProfileComplete: boolean;
}

/**
 * Where a signed-in user goes next. Mirrors the web's securitySetupGuard,
 * navigateAfterLogin and dashboardAccessGuard, in that order:
 * security setup → account activation → profile setup → dashboard.
 */
@Injectable({ providedIn: 'root' })
export class PostLoginService {
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly securitySetup = inject(SecuritySetupService);
  private readonly api = inject(ApiClient);
  private readonly router = inject(RouterExtensions);

  /** Store a new session, then continue to wherever the account should go next. */
  async signedIn(session: AuthSession): Promise<void> {
    this.sessionStore.save(session);
    this.securitySetup.status.set(null);
    await this.continue();
  }

  async continue(): Promise<void> {
    await this.router.navigate(await this.nextRoute(), { clearHistory: true, transition: { name: 'slide' } });
  }

  async nextRoute(): Promise<string[]> {
    const user = this.sessionStore.session()?.user;
    if (!user) return ['/login'];

    // If the check itself fails, carry on: the API still enforces setup on every request.
    const status = this.securitySetup.current() ?? (await this.securitySetup.refresh().catch(() => null));
    if (status && !status.requirementsCompleted) return ['/security-setup'];

    if (user.status === 'inactive') return ['/activate-account'];

    if (requiresProfileSetup(user.role, user.isProfileComplete, user.isMentorProfileComplete)) {
      return ['/profile-setup', user.role.toLowerCase() === 'mentor' ? 'mentor' : 'mentee'];
    }
    return ['/home'];
  }

  /** Update the stored user (e.g. after profile setup or activation). */
  updateUser(changes: Partial<AuthUser>): void {
    const session = this.sessionStore.session();
    if (session) this.sessionStore.save({ ...session, user: { ...session.user, ...changes } });
  }

  /**
   * App start with a saved session (web RestoreSession): refresh the user from
   * GET /auth/session. 401/403 ends the session; other failures keep the saved user.
   * Like the web, /auth/session carries no status, so the saved one is kept.
   */
  async restore(): Promise<boolean> {
    if (!this.sessionStore.session()) return false;
    try {
      const result = await this.api.get<ApiResponse<SessionApiData> | SessionApiData>(API_ENDPOINTS.auth.session, {
        auth: true,
      });
      const data = ('data' in result ? result.data : result) as SessionApiData | undefined;
      if (data?.id) {
        this.updateUser({
          id: data.id,
          email: data.email,
          fullName: data.fullName,
          role: data.role,
          isProfileComplete: data.isProfileComplete,
          isMentorProfileComplete: data.isMentorProfileComplete,
        });
      }
    } catch (error) {
      if (isApiError(error) && (error.status === 401 || error.status === 403)) {
        this.sessionStore.clear();
        return false;
      }
    }
    return !!this.sessionStore.session();
  }
}
