import { Injectable, inject, signal } from '@angular/core';
import type { UserAuthenticationStatusInterface } from '@gurokonekt/models/interfaces/auth-requirements/auth-requirements.model';
import { API_ENDPOINTS, ApiClient, ApiError, ApiResponse, isApiError } from '../api/api-client';
import { AuthSessionStore } from '../auth/auth-session';

export type SecuritySetupResult =
  | { status: 'done'; message: string }
  /** The sign-in is too old for this change; sign in again first. */
  | { status: 'reauth-required'; message: string }
  | { status: 'failed'; message: string };

/**
 * The sign-in methods the platform requires (#463) and how far this account is.
 * Mirrors apps/web/src/app/core/security-setup/security-setup.service.ts plus the
 * Google connect call from the web SignInMethodsService.
 */
@Injectable({ providedIn: 'root' })
export class SecuritySetupService {
  private readonly api = inject(ApiClient);
  private readonly sessionStore = inject(AuthSessionStore);

  readonly status = signal<UserAuthenticationStatusInterface | null>(null);

  /** The last answer, if it still belongs to the signed-in user (web keys it per token). */
  current(): UserAuthenticationStatusInterface | null {
    const status = this.status();
    return status && status.userId === this.sessionStore.session()?.user.id ? status : null;
  }

  async refresh(): Promise<UserAuthenticationStatusInterface> {
    const result = await this.api.get<ApiResponse<UserAuthenticationStatusInterface>>(
      API_ENDPOINTS.auth.securitySetup,
      { auth: true },
    );
    this.status.set(result.data);
    return result.data;
  }

  /** For accounts created with Google, which have no password yet. */
  async setPassword(newPassword: string, confirmPassword: string): Promise<SecuritySetupResult> {
    try {
      const result = await this.api.postJson<ApiResponse<UserAuthenticationStatusInterface>>(
        API_ENDPOINTS.auth.securitySetupPassword,
        { newPassword, confirmPassword },
        { auth: true },
      );
      this.status.set(result.data);
      return { status: 'done', message: result.message };
    } catch (error) {
      return toResult(error, "We couldn't set your password. Please try again.");
    }
  }

  /** Links Google to this account. Supabase returns new tokens, which replace the stored ones. */
  async connectGoogle(idToken: string): Promise<SecuritySetupResult> {
    const session = this.sessionStore.session();
    try {
      const result = await this.api.postJson<
        ApiResponse<{ session: { accessToken: string; refreshToken: string } | null }>
      >(
        API_ENDPOINTS.signInMethods.google,
        { idToken, refreshToken: session?.refreshToken ?? '' },
        { auth: true },
      );
      const tokens = result.data?.session;
      const current = this.sessionStore.session(); // may have been refreshed meanwhile
      if (current && tokens) {
        this.sessionStore.save({ ...current, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
      }
      return { status: 'done', message: result.message || 'Google is now connected.' };
    } catch (error) {
      return toResult(error, 'Something went wrong. Please try again.');
    }
  }

}

function toResult(error: unknown, fallback: string): SecuritySetupResult {
  if (!isApiError(error)) return { status: 'failed', message: fallback };
  const { status, serverMessage, data } = error as ApiError;
  if (status === 403 && data?.reauthRequired) {
    return { status: 'reauth-required', message: serverMessage || 'Please sign in again to continue.' };
  }
  if (status === 0) {
    return { status: 'failed', message: 'Unable to reach the server. Please check your connection and try again.' };
  }
  // Nest validation messages arrive joined by newlines; the web shows the first one.
  return { status: 'failed', message: serverMessage?.split('\n')[0] || fallback };
}
