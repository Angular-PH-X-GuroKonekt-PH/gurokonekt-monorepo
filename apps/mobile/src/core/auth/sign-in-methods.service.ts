import { Injectable, inject } from '@angular/core';
import type {
  SignInMethodsChangeInterface,
  SignInMethodsInterface,
} from '@gurokonekt/models/interfaces/sign-in-methods/sign-in-methods.model';
import { API_ENDPOINTS, ApiClient, ApiError, ApiResponse, isApiError } from '../api/api-client';
import { AuthSessionStore } from './auth-session';

/** Outcome of a sign-in method change (web SignInMethodsService results). */
export type SignInMethodResult<T = undefined> =
  | { status: 'done'; message: string; data: T }
  /** The sign-in is older than the API's reauth window; sign in again first. */
  | { status: 'reauth-required'; message: string }
  | { status: 'failed'; message: string };

const NETWORK_MESSAGE = 'Unable to reach the server. Please check your connection and try again.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

/**
 * How this account signs in: password, Google and passkey count.
 * Mirrors apps/web/src/app/core/auth/services/sign-in-methods.service.ts.
 */
@Injectable({ providedIn: 'root' })
export class SignInMethodsService {
  private readonly api = inject(ApiClient);
  private readonly sessionStore = inject(AuthSessionStore);

  async list(): Promise<SignInMethodsInterface> {
    const result = await this.api.get<ApiResponse<SignInMethodsInterface>>(API_ENDPOINTS.signInMethods.list, {
      auth: true,
    });
    return result.data;
  }

  /** Links Google. Supabase returns new tokens, which replace the stored ones. */
  async connectGoogle(idToken: string): Promise<SignInMethodResult<SignInMethodsInterface | null>> {
    try {
      const result = await this.api.postJson<ApiResponse<SignInMethodsChangeInterface>>(
        API_ENDPOINTS.signInMethods.google,
        { idToken, refreshToken: this.sessionStore.session()?.refreshToken ?? '' },
        { auth: true },
      );
      this.storeTokens(result.data);
      return { status: 'done', message: result.message || 'Google is now connected.', data: result.data?.methods ?? null };
    } catch (error) {
      return toSignInMethodResult(error);
    }
  }

  async disconnectGoogle(): Promise<SignInMethodResult<SignInMethodsInterface | null>> {
    try {
      const result = await this.api.delete<ApiResponse<SignInMethodsChangeInterface>>(
        API_ENDPOINTS.signInMethods.google,
        { auth: true },
        { refreshToken: this.sessionStore.session()?.refreshToken ?? '' },
      );
      this.storeTokens(result.data);
      return {
        status: 'done',
        message: result.message || 'Google has been disconnected.',
        data: result.data?.methods ?? null,
      };
    } catch (error) {
      return toSignInMethodResult(error);
    }
  }

  private storeTokens(change: SignInMethodsChangeInterface | undefined): void {
    const tokens = change?.session;
    const current = this.sessionStore.session(); // may have been refreshed meanwhile
    if (current && tokens) {
      this.sessionStore.save({ ...current, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
    }
  }
}

/** Shared error mapping for sign-in method and passkey changes. */
export function toSignInMethodResult(error: unknown, fallback = GENERIC_MESSAGE): SignInMethodResult<never> {
  if (!isApiError(error)) return { status: 'failed', message: fallback };
  const { status, serverMessage, data } = error as ApiError;
  if (status === 403 && data?.reauthRequired) {
    return { status: 'reauth-required', message: serverMessage || 'Please sign in again to continue.' };
  }
  if (status === 0) return { status: 'failed', message: NETWORK_MESSAGE };
  // Nest validation messages arrive joined by newlines; the web shows the first one.
  return { status: 'failed', message: serverMessage?.split('\n')[0] || fallback };
}
