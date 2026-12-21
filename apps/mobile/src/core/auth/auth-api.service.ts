import { Injectable, inject } from '@angular/core';
import type { RegisterMenteeRequest } from '@gurokonekt/models/interfaces/auth/register-mentee-request.interface';
import type { RegisterMentorRequest } from '@gurokonekt/models/interfaces/auth/register-mentor-request.interface';
import type {
  GoogleRegistrationPrefillInterface,
  GoogleRegistrationRequiredInterface,
} from '@gurokonekt/models/interfaces/auth/signin.model';
import { API_ENDPOINTS, ApiClient, ApiError, isApiError } from '../api/api-client';
import { buildMultipart } from '../api/multipart';
import { PickedDocument, readDocumentBytes } from '../files/picked-document';
import { AuthSession, toAuthSession } from './auth-session';

/** Mentor request as sent from mobile: the document is a picked file, not a browser File. */
export type MobileRegisterMentorRequest = Omit<RegisterMentorRequest, 'files'> & {
  files: PickedDocument[];
};

/** Google tokens + profile prefill returned when a Google account has no GuroKonekt account yet. */
export interface GoogleRegistrationContext {
  registrationToken: string;
  refreshToken?: string;
  prefill: GoogleRegistrationPrefillInterface;
}

export type GoogleSignInResult =
  | { kind: 'signed-in'; session: AuthSession }
  | { kind: 'registration-required'; context: GoogleRegistrationContext };

/** Mentee registration fields minus email and password, which Google covers. */
export interface RegisterMenteeWithGoogleRequest {
  registrationToken: string;
  refreshToken?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  phoneNumber: string;
  country: string;
  timezone: string;
  language: string;
}

export interface RegisterMentorWithGoogleRequest extends RegisterMenteeWithGoogleRequest {
  yearsOfExperience: number;
  linkedInUrl?: string;
  areasOfExpertise: string[];
  files: PickedDocument[];
}

/** Error surfaced to the UI; `status` lets callers react to 401/409. */
export interface RegistrationError {
  status: number;
  message: string;
}

/**
 * Registration and Google sign-up calls. Request shapes and error wording
 * mirror apps/web/src/app/core/auth/services/auth.service.ts and auth.state.ts.
 */
@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly api = inject(ApiClient);

  async registerMentee(data: RegisterMenteeRequest): Promise<void> {
    try {
      await this.api.postJson(API_ENDPOINTS.auth.registerMentee, data);
    } catch (error) {
      throw toRegistrationError(error);
    }
  }

  async registerMentor(data: MobileRegisterMentorRequest): Promise<void> {
    const fields: Array<[string, string]> = [
      ['firstName', data.firstName],
      ['lastName', data.lastName],
    ];
    if (data.middleName) fields.push(['middleName', data.middleName]);
    if (data.suffix) fields.push(['suffix', data.suffix]);
    fields.push(
      ['email', data.email],
      ['password', data.password],
      ['confirmPassword', data.confirmPassword],
      ['country', data.country],
      ['timezone', data.timezone],
      ['language', data.language],
      ['phoneNumber', data.phoneNumber],
      ['yearsOfExperience', String(data.yearsOfExperience)],
    );
    if (data.linkedInUrl) fields.push(['linkedInUrl', data.linkedInUrl]);
    // The API parses this JSON string (same encoding as the web app).
    fields.push(['areasOfExpertise', JSON.stringify(data.areasOfExpertise)]);
    if (data.emailRedirectTo) fields.push(['emailRedirectTo', data.emailRedirectTo]);

    try {
      await this.api.postMultipart(
        API_ENDPOINTS.auth.registerMentor,
        buildMultipart(fields, this.toMultipartFiles(data.files)),
      );
    } catch (error) {
      throw toRegistrationError(error);
    }
  }

  /** Email/password sign-in. Error wording matches the web getAuthErrorMessage. */
  async login(credentials: { email: string; password: string }): Promise<AuthSession> {
    let response: unknown;
    try {
      response = await this.api.postJson(API_ENDPOINTS.auth.login, credentials);
    } catch (error) {
      throw toLoginError(error);
    }
    return toAuthSession(response);
  }

  async signInWithGoogle(idToken: string): Promise<GoogleSignInResult> {
    try {
      const response = await this.api.postJson<{ data?: Partial<GoogleRegistrationRequiredInterface> }>(
        API_ENDPOINTS.auth.googleLogin,
        { idToken },
      );
      const data = response?.data;
      if (data?.registrationRequired && data.registration && data.prefill) {
        return {
          kind: 'registration-required',
          context: { ...data.registration, prefill: data.prefill },
        };
      }
      return { kind: 'signed-in', session: toAuthSession(response) };
    } catch (error) {
      throw toGoogleError(error, 'Google sign-in failed. Please try again.');
    }
  }

  async registerMenteeWithGoogle(payload: RegisterMenteeWithGoogleRequest): Promise<void> {
    try {
      await this.api.postJson(API_ENDPOINTS.auth.googleRegisterMentee, payload);
    } catch (error) {
      throw toGoogleError(error, 'Registration failed. Please try again.');
    }
  }

  async registerMentorWithGoogle(payload: RegisterMentorWithGoogleRequest): Promise<void> {
    const fields: Array<[string, string]> = [['registrationToken', payload.registrationToken]];
    if (payload.refreshToken) fields.push(['refreshToken', payload.refreshToken]);
    fields.push(['firstName', payload.firstName], ['lastName', payload.lastName]);
    if (payload.middleName) fields.push(['middleName', payload.middleName]);
    if (payload.suffix) fields.push(['suffix', payload.suffix]);
    fields.push(
      ['country', payload.country],
      ['timezone', payload.timezone],
      ['language', payload.language],
      ['phoneNumber', payload.phoneNumber],
      ['yearsOfExperience', String(payload.yearsOfExperience)],
    );
    if (payload.linkedInUrl) fields.push(['linkedInUrl', payload.linkedInUrl]);
    fields.push(['areasOfExpertise', JSON.stringify(payload.areasOfExpertise)]);

    try {
      await this.api.postMultipart(
        API_ENDPOINTS.auth.googleRegisterMentor,
        buildMultipart(fields, this.toMultipartFiles(payload.files)),
      );
    } catch (error) {
      throw toGoogleError(error, 'Registration failed. Please try again.');
    }
  }

  private toMultipartFiles(files: PickedDocument[]) {
    return files.map((file) => ({
      field: 'files',
      filename: file.name,
      mimeType: file.type || 'application/octet-stream',
      bytes: readDocumentBytes(file),
    }));
  }
}

const UNREACHABLE = 'Unable to reach the server. Please check your connection and try again.';

/** Same wording as the web AuthState error mapping for registration. */
function toRegistrationError(error: unknown): RegistrationError {
  if (!isApiError(error)) {
    return { status: -1, message: 'An unexpected error occurred. Please try again.' };
  }
  const { status, serverMessage } = error as ApiError;
  let message: string;
  if (status === 0) message = UNREACHABLE;
  else if (status === 400) message = serverMessage || 'Please check your information and try again.';
  else if (status === 409) message = 'An account with this email already exists. Please try logging in instead.';
  else if (status === 429) message = serverMessage || 'Too many attempts. Please try again later.';
  else if (status === 500) message = 'Server error. Please try again in a few moments.';
  else message = serverMessage || 'An unexpected error occurred. Please try again.';
  return { status, message };
}

const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

/** Same wording as the web getAuthErrorMessage / mapStatusToMessage for /auth/login. */
function toLoginError(error: unknown): RegistrationError {
  if (!isApiError(error)) {
    return { status: -1, message: 'An unexpected error occurred. Please try again.' };
  }
  const { status, serverMessage, errorCode } = error as ApiError;
  let message: string;
  if (status === 401 && errorCode === 'SESSION_EXPIRED') message = SESSION_EXPIRED_MESSAGE;
  else if (status === 401) message = 'Invalid email or password. Please try again.';
  else if (status === 403) message = serverMessage || 'Please verify your email before logging in.';
  else if (status === 0) message = 'We could not reach the server. Check your connection and try again.';
  else if (status === 400) message = serverMessage || 'Please check your information and try again.';
  else if (status === 404) message = serverMessage || 'We could not find what you were looking for. Please try again later.';
  else if (status === 422) message = 'Validation failed. Please check your inputs and try again.';
  else if (status === 429) message = serverMessage || 'Too many requests. Please wait a moment before trying again.';
  else if (status === 500) message = 'Server error. Please try again in a few moments.';
  else if (status === 503) message = 'Service temporarily unavailable. Please try again later.';
  else message = serverMessage || 'An unexpected error occurred. Please try again.';
  return { status, message };
}

/** Same wording as the web AuthService Google error handler. */
function toGoogleError(error: unknown, fallback: string): RegistrationError {
  if (!isApiError(error)) return { status: -1, message: fallback };
  const { status, serverMessage } = error as ApiError;
  let message: string;
  if (status === 0) message = UNREACHABLE;
  else if (status === 409 && serverMessage === 'User already exists') {
    message = 'You already have a GuroKonekt account. Please log in with Google instead.';
  } else message = serverMessage || fallback;
  return { status, message };
}
