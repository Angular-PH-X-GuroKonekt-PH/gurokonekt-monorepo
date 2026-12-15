import { Injectable } from '@angular/core';
import { Http, HttpResponse } from '@nativescript/core';
import { environment } from '../../environments/environment';
import { MultipartBody } from './multipart';

/** Endpoint paths, mirroring apps/web/src/app/shared/constants/api-endpoints.constants.ts. */
export const API_ENDPOINTS = {
  auth: {
    registerMentee: '/auth/register-mentee',
    registerMentor: '/auth/register-mentor',
    googleLogin: '/auth/signin/google',
    googleRegisterMentee: '/auth/register-mentee/google',
    googleRegisterMentor: '/auth/register-mentor/google',
  },
} as const;

/** Normalised API failure. `status` is 0 when the server could not be reached. */
export interface ApiError {
  status: number;
  /** Message from the API body, when there is one. */
  serverMessage?: string;
  errorCode?: string;
}

export function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null && 'status' in value;
}

/**
 * Thin JSON/multipart client over @nativescript/core Http.
 *
 * Angular's HttpClient can't send files from NativeScript (core FormData only
 * URL-encodes strings), so multipart bodies are built by hand and every call
 * goes through here for consistent error handling.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  postJson<T>(path: string, body: unknown): Promise<T> {
    return this.send<T>(path, {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }, JSON.stringify(body));
  }

  postMultipart<T>(path: string, body: MultipartBody): Promise<T> {
    return this.send<T>(path, {
      'Content-Type': body.contentType,
      Accept: 'application/json',
    }, body.data);
  }

  private async send<T>(
    path: string,
    headers: Record<string, string>,
    content: string | ArrayBuffer,
  ): Promise<T> {
    let response: HttpResponse;
    try {
      response = await Http.request({
        url: `${environment.apiUrl}${path}`,
        method: 'POST',
        headers,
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
      } satisfies ApiError;
    }
    return json as T;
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
