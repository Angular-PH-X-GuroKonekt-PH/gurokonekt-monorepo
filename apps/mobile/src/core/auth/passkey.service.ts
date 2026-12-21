import { Injectable, inject } from '@angular/core';
import type { PasskeySummaryInterface } from '@gurokonekt/models/interfaces/passkey/passkey.model';
import { API_ENDPOINTS, ApiClient, ApiResponse } from '../api/api-client';
import { SignInMethodResult, toSignInMethodResult } from './sign-in-methods.service';

/**
 * List, rename and remove passkeys (web PasskeyService). Adding one needs the
 * platform credential manager, so the app sends people to the website for that.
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
