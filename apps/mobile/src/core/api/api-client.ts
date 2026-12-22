import { Injectable, inject } from '@angular/core';
import { Http, HttpResponse } from '@nativescript/core';
import { AUTH_SETUP_REQUIRED_ERROR_CODE } from '@gurokonekt/models/interfaces/auth-requirements/auth-requirements.model';
import { environment } from '../../environments/environment';
import { SessionService } from '../auth/session.service';
import { ApiError, isApiError } from './api-errors';
import { MultipartBody } from './multipart';

export { isApiError } from './api-errors';
export type { ApiError } from './api-errors';

/** Endpoint paths, mirroring apps/web/src/app/shared/constants/api-endpoints.constants.ts. */
export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    session: '/auth/session',
    registerMentee: '/auth/register-mentee',
    registerMentor: '/auth/register-mentor',
    googleLogin: '/auth/signin/google',
    googleRegisterMentee: '/auth/register-mentee/google',
    googleRegisterMentor: '/auth/register-mentor/google',
    securitySetup: '/auth/security-setup',
    securitySetupPassword: '/auth/security-setup/password',
  },
  signInMethods: {
    list: '/auth/sign-in-methods',
    google: '/auth/sign-in-methods/google',
  },
  passkeys: {
    list: '/auth/passkeys',
    registrationOptions: '/auth/passkeys/registration/options',
    registrationVerify: '/auth/passkeys/registration/verify',
    authenticationOptions: '/auth/passkeys/authentication/options',
    authenticationVerify: '/auth/passkeys/authentication/verify',
    byId: (id: string) => `/auth/passkeys/${id}`,
  },
  user: {
    // The web profile service hard-codes these two paths too.
    profile: (userId: string) => `/user/${userId}/profile`,
    dashboard: (userId: string) => `/user/${userId}/dashboard`,
    activationRequest: (userId: string) => `/user/${userId}/activation-request`,
    activate: (userId: string) => `/user/${userId}/activate`,
    deactivateInitiate: (userId: string) => `/user/${userId}/deactivate/initiate`,
    availabilitySlots: (userId: string) => `/user/${userId}/availability/slots`,
    availability: (userId: string) => `/user/${userId}/availability`,
    availabilitySlot: (userId: string) => `/user/${userId}/availability/slot`,
    availabilityOverride: (userId: string, overrideId?: string) =>
      `/user/${userId}/availability/override${overrideId ? `/${overrideId}` : ''}`,
  },
  booking: {
    forUser: (userId: string) => `/booking/user/${userId}`,
    mentor: '/booking/mentor',
    byId: (id: string) => `/booking/${id}`,
    approve: (id: string) => `/booking/${id}/approve`,
    reject: (id: string) => `/booking/${id}/reject`,
    cancel: (id: string) => `/booking/${id}/cancel`,
    complete: (id: string) => `/booking/${id}/complete`,
    create: '/booking',
    mentorBookedSlots: (mentorId: string) => `/booking/mentor/${mentorId}/booked-slots`,
  },
  notifications: {
    me: '/notification/me',
    read: (id: string) => `/notification/${id}/read`,
    byId: (id: string) => `/notification/${id}`,
  },
  reviews: '/reviews',
  search: {
    list: '/search',
    mentor: (userId: string) => `/search/mentor/${userId}`,
    recommended: '/search/recommended',
  },
  badges: {
    me: '/badges/me',
    featured: '/badges/me/featured',
  },
} as const;

/** The API's standard envelope (web ApiResponse). */
export interface ApiResponse<T> {
  status?: string;
  statusCode?: number;
  message: string;
  data: T;
}

export interface RequestOptions {
  /** Send the signed-in user's token, refreshing it if needed (web auth interceptor). */
  auth?: boolean;
  query?: Record<string, string | number | undefined>;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/**
 * Thin JSON/multipart client over @nativescript/core Http.
 *
 * Angular's HttpClient can't send files from NativeScript (core FormData only
 * URL-encodes strings), so multipart bodies are built by hand and every call
 * goes through here for consistent error and session handling.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly session = inject(SessionService);

  get<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>('GET', path, {}, undefined, options);
  }

  /** DELETE, optionally with a JSON body (e.g. DELETE /user/:id/availability/slot). */
  delete<T>(path: string, options: RequestOptions = {}, body?: unknown): Promise<T> {
    return body === undefined
      ? this.request<T>('DELETE', path, {}, undefined, options)
      : this.json<T>('DELETE', path, body, options);
  }

  postJson<T>(path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
    return this.json<T>('POST', path, body, options);
  }

  patchJson<T>(path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
    return this.json<T>('PATCH', path, body, options);
  }

  putJson<T>(path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
    return this.json<T>('PUT', path, body, options);
  }

  postMultipart<T>(path: string, body: MultipartBody, options: RequestOptions = {}): Promise<T> {
    return this.request<T>('POST', path, { 'Content-Type': body.contentType }, body.data, options);
  }

  patchMultipart<T>(path: string, body: MultipartBody, options: RequestOptions = {}): Promise<T> {
    return this.request<T>('PATCH', path, { 'Content-Type': body.contentType }, body.data, options);
  }

  private json<T>(method: Method, path: string, body: unknown, options: RequestOptions): Promise<T> {
    return this.request<T>(method, path, { 'Content-Type': 'application/json' }, JSON.stringify(body), options);
  }

  private async request<T>(
    method: Method,
    path: string,
    headers: Record<string, string>,
    content: string | ArrayBuffer | undefined,
    options: RequestOptions,
  ): Promise<T> {
    if (!options.auth) return this.send<T>(method, path, headers, content, options, undefined);

    const token = await this.session.accessToken();
    if (!token) {
      this.session.expire();
      throw { status: 401, errorCode: 'SESSION_EXPIRED' } satisfies ApiError;
    }

    try {
      return await this.send<T>(method, path, headers, content, options, token);
    } catch (error) {
      if (!isApiError(error)) throw error;
      if (error.status === 401) {
        // Refresh once and retry, as the web interceptor does.
        if (await this.session.refresh()) {
          const retryToken = await this.session.accessToken();
          if (retryToken) {
            try {
              return await this.send<T>(method, path, headers, content, options, retryToken);
            } catch (retryError) {
              if (isApiError(retryError) && retryError.status === 401) this.session.expire();
              throw retryError;
            }
          }
        }
        this.session.expire();
      } else if (error.status === 403 && error.errorCode === AUTH_SETUP_REQUIRED_ERROR_CODE) {
        // A required sign-in method is missing, e.g. one switched on mid-session (#463).
        this.session.setupRequired();
      }
      throw error;
    }
  }

  private async send<T>(
    method: Method,
    path: string,
    headers: Record<string, string>,
    content: string | ArrayBuffer | undefined,
    options: RequestOptions,
    token: string | undefined,
  ): Promise<T> {
    const requestHeaders: Record<string, string> = { Accept: 'application/json', ...headers };
    if (token) requestHeaders['Authorization'] = `Bearer ${token}`;

    let response: HttpResponse;
    try {
      response = await Http.request({
        url: `${environment.apiUrl}${path}${this.queryString(options.query)}`,
        method,
        headers: requestHeaders,
        content,
        timeout: 60000,
      });
    } catch {
      throw { status: 0 } satisfies ApiError;
    }

    const json = this.parseJson(response);
    const status = response.statusCode;
    if (status >= 400) {
      throw {
        status,
        serverMessage: this.extractMessage(json),
        errorCode: json?.errorCode ?? json?.error?.errorCode,
        data: json?.data ?? json?.error?.data,
      } satisfies ApiError;
    }
    return json as T;
  }

  private queryString(query?: Record<string, string | number | undefined>): string {
    if (!query) return '';
    const parts = Object.entries(query)
      .filter(([, value]) => value !== undefined && value !== '')
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    return parts.length ? `?${parts.join('&')}` : '';
  }

  private parseJson(response: HttpResponse): any {
    try {
      return response.content?.toJSON();
    } catch {
      return undefined;
    }
  }

  /** Nest returns `message` as a string or, for validation errors, a string array. */
  private extractMessage(json: any): string | undefined {
    const message = json?.message ?? json?.error?.message;
    if (Array.isArray(message)) return message.join('\n');
    return typeof message === 'string' && message ? message : undefined;
  }
}
