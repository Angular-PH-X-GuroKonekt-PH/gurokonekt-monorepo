import { Injectable, inject } from '@angular/core';
import type {
  CreateReviewRequest,
  ReviewInterface,
  ReviewListResponseInterface,
} from '@gurokonekt/models/interfaces/review/review.model';
import { API_ENDPOINTS, ApiClient, ApiResponse } from '../api/api-client';
import { getErrorMessage } from '../api/api-errors';

/** Matches the web REVIEW_MAX_LENGTH and the API's CreateReviewDto. */
export const REVIEW_MAX_LENGTH = 1000;
/** Web REVIEW_DEFAULT_LIMIT: the profile shows the first page only. */
export const REVIEW_DEFAULT_LIMIT = 5;

export const EMPTY_REVIEW_LIST: ReviewListResponseInterface = {
  data: [],
  total: 0,
  page: 1,
  limit: REVIEW_DEFAULT_LIMIT,
  totalPages: 1,
  averageRating: null,
  ratingCount: 0,
};

/** Port of apps/web/src/app/features/mentee/services/review.service.ts, plus the per-booking lookup. */
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly api = inject(ApiClient);
  /** bookingId → reviewed, so "Add review" can hide without asking twice. */
  private readonly reviewed = new Map<string, boolean>();

  /** A mentor's newest reviews (GET /reviews?mentorId=). Errors → empty list, like web. */
  async listForMentor(mentorId: string): Promise<ReviewListResponseInterface> {
    try {
      const result = await this.api.get<ApiResponse<ReviewListResponseInterface>>(API_ENDPOINTS.reviews, {
        auth: true,
        query: { mentorId, page: 1, limit: REVIEW_DEFAULT_LIMIT },
      });
      return result.data ?? EMPTY_REVIEW_LIST;
    } catch {
      return EMPTY_REVIEW_LIST;
    }
  }

  /** True when this mentee already reviewed the booking (GET /reviews?bookingId=). Unknown → false. */
  async hasReview(bookingId: string): Promise<boolean> {
    const cached = this.reviewed.get(bookingId);
    if (cached !== undefined) return cached;
    try {
      const result = await this.api.get<ApiResponse<ReviewInterface | null>>(API_ENDPOINTS.reviews, {
        auth: true,
        query: { bookingId },
      });
      const has = !!result.data;
      this.reviewed.set(bookingId, has);
      return has;
    } catch {
      return false;
    }
  }

  /** Resolves on success; rejects with the message to show (server's, mapped like web). */
  async create(request: CreateReviewRequest): Promise<void> {
    try {
      await this.api.postJson(API_ENDPOINTS.reviews, request, { auth: true });
      this.reviewed.set(request.bookingId, true);
    } catch (error) {
      if ((error as { status?: number })?.status === 409) this.reviewed.set(request.bookingId, true);
      throw new Error(getErrorMessage(error));
    }
  }
}
