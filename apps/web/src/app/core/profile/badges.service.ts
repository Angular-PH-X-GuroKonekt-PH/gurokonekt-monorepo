import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import type { UserAchievementsInterface } from '@gurokonekt/models/interfaces/badge/badge.model';

import { API_CONFIG } from '../config/api.config';
import { ApiResponse } from '../../shared/interfaces/api-response.interface';
import { buildApiUrl } from '../../shared/utils/api.util';
import { handleApiError, validateApiResponse } from '../../shared/helpers/api-response.helper';

@Injectable({
  providedIn: 'root',
})
export class BadgesService {
  private readonly http = inject(HttpClient);

  /** The signed-in user's badges: progress, unlock date, and which ones are featured. */
  getMine(): Observable<UserAchievementsInterface> {
    return this.http
      .get<ApiResponse<UserAchievementsInterface>>(buildApiUrl(API_CONFIG.endpoints.badges.me))
      .pipe(
        map((response) => achievementsFromResponse(response, 'Failed to load achievements')),
        catchError(handleApiError),
      );
  }

  /** Replaces the featured selection. An empty list clears it. */
  setFeatured(badgeIds: string[]): Observable<UserAchievementsInterface> {
    return this.http
      .put<ApiResponse<UserAchievementsInterface>>(buildApiUrl(API_CONFIG.endpoints.badges.featured), { badgeIds })
      .pipe(
        map((response) => achievementsFromResponse(response, 'Failed to update featured badges')),
        catchError(handleApiError),
      );
  }
}

/**
 * The shared helper turns a missing payload into an empty array.
 * Achievements is an object, so a missing payload stays an error.
 */
function achievementsFromResponse(
  response: ApiResponse<UserAchievementsInterface>,
  fallbackMessage: string,
): UserAchievementsInterface {
  const data = validateApiResponse(response, fallbackMessage);
  if (!data || Array.isArray(data)) {
    throw {
      message: response.message || fallbackMessage,
      statusCode: response.statusCode || 500,
    };
  }

  return data;
}
