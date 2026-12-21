import { Injectable, inject } from '@angular/core';
import type { MenteePreferredSessionType, UserAvailabilityInterface } from '@gurokonekt/models/interfaces/user/user.model';
import { API_ENDPOINTS, ApiClient, ApiResponse } from '../../core/api/api-client';
import { getErrorMessage, isSessionExpiredError } from '../../core/api/api-errors';
import { buildMultipart } from '../../core/api/multipart';
import { PickedDocument, readDocumentBytes } from '../../core/files/picked-document';

export interface MenteeSetupData {
  bio: string;
  learningGoals: string[];
  areasOfInterest: string[];
  preferredSessionType: MenteePreferredSessionType[];
}

export interface MentorSetupData {
  bio: string;
  areasOfExpertise: string[];
  skills: string[];
  availability: UserAvailabilityInterface[];
}

/** Error for the page; session expiry is already handled (toast + login) by ApiClient. */
export interface SetupError {
  message: string;
  sessionExpired: boolean;
}

/**
 * PATCH /user/{id}/profile as multipart, encoded exactly like the web
 * ProfileService (arrays as repeated `key[]`, availability as a JSON string).
 */
@Injectable({ providedIn: 'root' })
export class ProfileSetupService {
  private readonly api = inject(ApiClient);

  saveMentee(userId: string, data: MenteeSetupData, avatar: PickedDocument): Promise<void> {
    const fields: Array<[string, string]> = [['bio', data.bio]];
    appendArray(fields, 'learningGoals', data.learningGoals);
    appendArray(fields, 'areasOfInterest', data.areasOfInterest);
    appendArray(fields, 'preferredSessionType', data.preferredSessionType);
    fields.push(['updatedById', userId]);
    return this.send(userId, fields, avatar, 'Failed to update profile');
  }

  saveMentor(userId: string, data: MentorSetupData, avatar: PickedDocument): Promise<void> {
    const fields: Array<[string, string]> = [['bio', data.bio]];
    appendArray(fields, 'areasOfExpertise', data.areasOfExpertise);
    appendArray(fields, 'skills', data.skills);
    fields.push(['availability', JSON.stringify(data.availability)], ['updatedById', userId]);
    return this.send(userId, fields, avatar, 'Failed to update mentor profile');
  }

  /** Setup always sends a photo; Settings → Edit Profile only when a new one was picked. */
  async send(userId: string, fields: Array<[string, string]>, avatar: PickedDocument | null, fallback: string) {
    let response: ApiResponse<unknown>;
    const files = avatar
      ? [{ field: 'avatar', filename: avatar.name, mimeType: avatar.type, bytes: readDocumentBytes(avatar) }]
      : [];
    try {
      response = await this.api.patchMultipart<ApiResponse<unknown>>(
        API_ENDPOINTS.user.profile(userId),
        buildMultipart(fields, files),
        { auth: true },
      );
    } catch (error) {
      throw { message: getErrorMessage(error), sessionExpired: isSessionExpiredError(error) } satisfies SetupError;
    }
    // Web validateApiResponse: a statusCode other than 200 is a failure.
    if (response?.statusCode !== undefined && response.statusCode !== 200) {
      throw { message: response.message || fallback, sessionExpired: false } satisfies SetupError;
    }
  }
}

/** Trimmed, empties dropped, one `key[]` entry per value; nothing when empty. */
function appendArray(fields: Array<[string, string]>, key: string, values: string[]): void {
  for (const value of values.map((v) => v.trim()).filter(Boolean)) fields.push([`${key}[]`, value]);
}
