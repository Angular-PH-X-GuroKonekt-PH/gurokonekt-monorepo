import { Injectable, inject } from '@angular/core';
import {
  BookingCardInterface,
  BookingListResponse,
  BookingSortBy,
  BookingSortOrder,
  BookingStatus,
} from '@gurokonekt/models/interfaces/booking/booking.model';
import type {
  AvailabilitySlotInstanceInterface,
} from '@gurokonekt/models/interfaces/user/user.model';
import type { MentorBookedSlotInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import { API_ENDPOINTS, ApiClient, ApiResponse } from '../api/api-client';
import { getErrorMessage, isApiError } from '../api/api-errors';

export interface BookingQuery {
  page: number;
  limit: number;
  status?: BookingStatus;
  sortBy?: BookingSortBy;
  sortOrder?: BookingSortOrder;
}

export interface BookingPage {
  items: BookingCardInterface[];
  total: number;
}

/** Outcome of a booking action; failures carry the server's message when there is one. */
export interface BookingActionResult {
  ok: boolean;
  booking: BookingCardInterface | null;
  message: string | null;
}

/** Port of apps/web/src/app/shared/services/booking.service.ts (mentee + mentor methods). */
@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly api = inject(ApiClient);

  /** Bookings where the user is mentee (or mentor). Errors fall back to an empty page, like web. */
  listForUser(userId: string, query: BookingQuery): Promise<BookingPage> {
    return this.list(API_ENDPOINTS.booking.forUser(userId), query);
  }

  listForMentor(query: BookingQuery): Promise<BookingPage> {
    return this.list(API_ENDPOINTS.booking.mentor, query);
  }

  /** All of a user's bookings (dashboard widgets; web getBookingsByUserId). */
  async allForUser(userId: string): Promise<BookingCardInterface[]> {
    try {
      const result = await this.api.get<ApiResponse<BookingListResponse>>(API_ENDPOINTS.booking.forUser(userId), { auth: true });
      return clean(result.data?.data ?? []);
    } catch {
      return [];
    }
  }

  async getById(id: string): Promise<BookingCardInterface | null> {
    try {
      const result = await this.api.get<ApiResponse<BookingCardInterface>>(API_ENDPOINTS.booking.byId(id), { auth: true });
      return result.data ? parse(result.data) : null;
    } catch {
      return null;
    }
  }

  /** Mentee books a slot (web createBooking). sessionDateTime is the slot's UTC start. */
  create(body: { mentorId: string; sessionDateTime: string; menteeNotes?: string }): Promise<BookingActionResult> {
    return this.act(() => this.api.postJson(API_ENDPOINTS.booking.create, body, { auth: true }));
  }

  /** A mentor's PENDING/APPROVED booking times. Errors → [] (web). */
  async bookedSlots(mentorId: string): Promise<MentorBookedSlotInterface[]> {
    try {
      const result = await this.api.get<ApiResponse<MentorBookedSlotInterface[]>>(API_ENDPOINTS.booking.mentorBookedSlots(mentorId), {
        auth: true,
      });
      return result.data ?? [];
    } catch {
      return [];
    }
  }

  /** Concrete bookable slots between two date keys. Errors → [] (web crashes here). */
  async availabilitySlots(mentorId: string, startDate: string, endDate: string): Promise<AvailabilitySlotInstanceInterface[]> {
    try {
      const result = await this.api.get<ApiResponse<{ slots: AvailabilitySlotInstanceInterface[] }>>(
        API_ENDPOINTS.user.availabilitySlots(mentorId),
        { auth: true, query: { startDate, endDate } },
      );
      return result.data?.slots ?? [];
    } catch {
      return [];
    }
  }

  /** Mentee cancels a pending request through the generic update endpoint (web updateBooking). */
  cancelAsMentee(id: string): Promise<BookingActionResult> {
    return this.act(() => this.api.patchJson(API_ENDPOINTS.booking.byId(id), { status: BookingStatus.CANCELLED }, { auth: true }));
  }

  approve(id: string, body: { sessionDateTime: string; sessionLink: string; mentorNotes: string }): Promise<BookingActionResult> {
    return this.act(() => this.api.patchJson(API_ENDPOINTS.booking.approve(id), body, { auth: true }));
  }

  reject(id: string, mentorNotes: string): Promise<BookingActionResult> {
    return this.act(() => this.api.patchJson(API_ENDPOINTS.booking.reject(id), { mentorNotes }, { auth: true }));
  }

  cancel(id: string, mentorNotes: string): Promise<BookingActionResult> {
    return this.act(() => this.api.patchJson(API_ENDPOINTS.booking.cancel(id), { mentorNotes }, { auth: true }));
  }

  complete(id: string): Promise<BookingActionResult> {
    return this.act(() => this.api.patchJson(API_ENDPOINTS.booking.complete(id), {}, { auth: true }));
  }

  update(id: string, body: { sessionDateTime: string; mentorNotes: string; sessionLink?: string }): Promise<BookingActionResult> {
    return this.act(() => this.api.patchJson(API_ENDPOINTS.booking.byId(id), body, { auth: true }));
  }

  private async list(path: string, query: BookingQuery): Promise<BookingPage> {
    try {
      const result = await this.api.get<ApiResponse<BookingListResponse>>(path, {
        auth: true,
        query: {
          page: query.page,
          limit: query.limit,
          status: query.status,
          sortBy: query.sortBy,
          sortOrder: query.sortOrder,
        },
      });
      return { items: clean(result.data?.data ?? []), total: result.data?.total ?? 0 };
    } catch {
      return { items: [], total: 0 };
    }
  }

  private async act(call: () => Promise<unknown>): Promise<BookingActionResult> {
    try {
      const result = (await call()) as ApiResponse<BookingCardInterface> | undefined;
      return { ok: true, booking: result?.data ? parse(result.data) : null, message: null };
    } catch (error) {
      // Improvement over web: keep the server's reason (e.g. outside available hours).
      return { ok: false, booking: null, message: serverReason(error) };
    }
  }
}

/**
 * The server's reason when it sent one (mapped like web getErrorMessage, e.g. 500 → generic);
 * null otherwise, so the caller shows the web's fixed failure text.
 */
function serverReason(error: unknown): string | null {
  if (!isApiError(error) || error.status === 401 || !error.serverMessage) return null;
  return getErrorMessage(error);
}

function parse(booking: BookingCardInterface): BookingCardInterface {
  return {
    ...booking,
    sessionDateTime: new Date(booking.sessionDateTime),
    createdAt: new Date(booking.createdAt),
    updatedAt: new Date(booking.updatedAt),
  };
}

function clean(bookings: BookingCardInterface[]): BookingCardInterface[] {
  return bookings.filter((b) => b.status !== BookingStatus.DELETED && !b.isDeleted).map(parse);
}
