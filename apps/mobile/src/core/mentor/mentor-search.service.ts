import { Injectable, inject } from '@angular/core';
import type {
  MentorProfileDetailInterface,
  MentorRecommendationResultInterface,
  MentorSearchItemInterface,
  MentorSearchResultInterface,
} from '@gurokonekt/models/interfaces/search/search.model';
import { API_ENDPOINTS, ApiClient, ApiResponse } from '../api/api-client';
import { getErrorMessage } from '../api/api-errors';
import { MentorSearchFilters, searchQuery } from './search-query';

export { EMPTY_FILTERS, searchQuery } from './search-query';
export type { MentorSearchFilters } from './search-query';

/** Port of web mentee-search-mentor.service.ts and mentor.service.ts getMentorProfileById. */
@Injectable({ providedIn: 'root' })
export class MentorSearchService {
  private readonly api = inject(ApiClient);

  /** Rejects with the message to show (web getErrorMessage). */
  async search(filters: MentorSearchFilters, page: number, limit = 10): Promise<{ results: MentorSearchItemInterface[]; total: number }> {
    try {
      const result = await this.api.get<ApiResponse<MentorSearchResultInterface | null>>(API_ENDPOINTS.search.list, {
        auth: true,
        query: searchQuery(filters, page, limit),
      });
      return { results: result.data?.results ?? [], total: result.data?.total ?? 0 };
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }

  async recommended(limit = 6): Promise<MentorRecommendationResultInterface> {
    try {
      const result = await this.api.get<ApiResponse<MentorRecommendationResultInterface | null>>(API_ENDPOINTS.search.recommended, {
        auth: true,
        query: { limit },
      });
      return result.data ?? { results: [], isPersonalized: false };
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }

  /** null when the mentor can't be loaded (404 not approved, network…). */
  async getMentor(userId: string): Promise<MentorProfileDetailInterface | null> {
    try {
      const result = await this.api.get<ApiResponse<MentorProfileDetailInterface>>(API_ENDPOINTS.search.mentor(userId), { auth: true });
      return result.data ?? null;
    } catch {
      return null;
    }
  }
}
