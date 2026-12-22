import { Injectable, inject } from '@angular/core';
import type { PasskeySummaryInterface } from '@gurokonekt/models/interfaces/passkey/passkey.model';
import { API_ENDPOINTS, ApiClient, ApiError, ApiResponse, isApiError } from '../api/api-client';
import { AuthSession, toAuthSession } from './auth-session';
import {
  NoPasskeyError,
  PasskeyCancelledError,
  PasskeyExistsError,
  PasskeyOptionsJSON,
  PasskeyUnsupportedError,
  createPasskey,
  getPasskey,
  thisDeviceName,
} from './native-passkey';
import { SignInMethodResult, toSignInMethodResult } from './sign-in-methods.service';

/** Outcome of adding a passkey or signing in with one (web PasskeyService results). */
export type PasskeyFlowResult<T> =
  | { status: 'done'; message: string; data: T }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
  | { status: 'failed'; message: string };

const NETWORK_MESSAGE = 'Unable to reach the server. Please check your connection and try again.';
const ADD_FAILED = "We couldn't add your passkey. Please try again.";
const SIGN_IN_FAILED = "We couldn't sign you in with a passkey. Please try again or use another sign-in method.";

/**
 * Passkeys for the signed-in user (list, rename, remove, add) and passkey
 * sign-in. Mirrors apps/web/src/app/core/auth/services/passkey.service.ts; the
 * browser's WebAuthn calls are replaced by the platform's (native-passkey.ts).
 */
@Injectable({ providedIn: 'root' })
export class PasskeyService {
  private readonly api = inject(ApiClient);

  async list(): Promise<PasskeySummaryInterface[]> {
    const result = await this.api.get<ApiResponse<PasskeySummaryInterface[]>>(API_ENDPOINTS.passkeys.list, {
      auth: true,
    });
    return result.data ?? [];
  }

  /** Server options → device creates the passkey → server verifies and saves it. */
  async register(name = thisDeviceName()): Promise<PasskeyFlowResult<PasskeySummaryInterface>> {
    let options: PasskeyOptionsJSON;
    try {
      options = (
        await this.api.postJson<ApiResponse<PasskeyOptionsJSON>>(API_ENDPOINTS.passkeys.registrationOptions, {}, { auth: true })
      ).data;
    } catch (error) {
      return { status: 'failed', message: apiMessage(error, ADD_FAILED) };
    }

    let response: Record<string, unknown>;
    try {
      response = await createPasskey(options);
    } catch (error) {
      if (error instanceof PasskeyCancelledError) return { status: 'cancelled' };
      if (error instanceof PasskeyUnsupportedError) return { status: 'unsupported' };
      if (error instanceof PasskeyExistsError) {
        return { status: 'failed', message: 'This device already has a passkey for your account.' };
      }
      return { status: 'failed', message: ADD_FAILED };
    }

    try {
      const result = await this.api.postJson<ApiResponse<PasskeySummaryInterface>>(
        API_ENDPOINTS.passkeys.registrationVerify,
        { response, name },
        { auth: true },
      );
      return { status: 'done', message: result.message || 'Your passkey has been added.', data: result.data };
    } catch (error) {
      return { status: 'failed', message: apiMessage(error, ADD_FAILED) };
    }
  }

  /** Discoverable sign-in: the device offers its GuroKonekt passkeys, no email needed. */
  async signIn(): Promise<PasskeyFlowResult<AuthSession>> {
    let options: PasskeyOptionsJSON;
    try {
      options = (await this.api.postJson<ApiResponse<PasskeyOptionsJSON>>(API_ENDPOINTS.passkeys.authenticationOptions, {}))
        .data;
    } catch (error) {
      return { status: 'failed', message: apiMessage(error, SIGN_IN_FAILED) };
    }

    let response: Record<string, unknown>;
    try {
      response = await getPasskey(options);
    } catch (error) {
      if (error instanceof PasskeyCancelledError) return { status: 'cancelled' };
      if (error instanceof PasskeyUnsupportedError) return { status: 'unsupported' };
      if (error instanceof NoPasskeyError) {
        return { status: 'failed', message: "There's no GuroKonekt passkey on this device. Sign in another way." };
      }
      return { status: 'failed', message: SIGN_IN_FAILED };
    }

    try {
      const result = await this.api.postJson<unknown>(API_ENDPOINTS.passkeys.authenticationVerify, { response });
      return { status: 'done', message: 'Signed in with passkey successfully', data: toAuthSession(result) };
    } catch (error) {
      return { status: 'failed', message: apiMessage(error, SIGN_IN_FAILED) };
    }
  }

  async rename(id: string, name: string): Promise<SignInMethodResult<PasskeySummaryInterface>> {
    try {
      const result = await this.api.patchJson<ApiResponse<PasskeySummaryInterface>>(
        API_ENDPOINTS.passkeys.byId(id),
        { name },
        { auth: true },
      );
      return { status: 'done', message: result.message || 'Passkey renamed.', data: result.data };
    } catch (error) {
      return toSignInMethodResult(error);
    }
  }

  async remove(id: string): Promise<SignInMethodResult> {
    try {
      const result = await this.api.delete<ApiResponse<{ id: string }>>(API_ENDPOINTS.passkeys.byId(id), { auth: true });
      return {
        status: 'done',
        message: result.message || 'Passkey removed. It can no longer be used to sign in.',
        data: undefined,
      };
    } catch (error) {
      return toSignInMethodResult(error);
    }
  }
}

/** Web: the server's message, or the network / fallback wording. */
function apiMessage(error: unknown, fallback: string): string {
  if (!isApiError(error)) return error instanceof Error && error.message ? error.message : fallback;
  const { status, serverMessage } = error as ApiError;
  if (status === 0) return NETWORK_MESSAGE;
  return serverMessage?.split('\n')[0] || fallback;
}
