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
  | { kind: 'signed-in' }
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
      return { kind: 'signed-in' };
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
