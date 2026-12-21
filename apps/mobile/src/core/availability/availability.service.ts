import { Injectable, inject } from '@angular/core';
import type {
  AvailabilityOverrideInterface,
  AvailabilityOverrideType,
  DaysInWeek,
  TimeFrameInterface,
  UserAvailabilityInterface,
} from '@gurokonekt/models/interfaces/user/user.model';
import { API_ENDPOINTS, ApiClient, ApiResponse, isApiError } from '../api/api-client';
import { getErrorMessage } from '../api/api-errors';
import { AuthSessionStore } from '../auth/auth-session';

/** The server always uses 60-minute sessions (DEFAULT_SESSION_DURATION_MINUTES). */
export const SESSION_DURATION_MINUTES = 60;

export interface MentorAvailability {
  sessionDurationMinutes: number;
  availability: UserAvailabilityInterface[];
  availabilityTimezone: string;
  availabilityOverrides: AvailabilityOverrideInterface[];
}

export interface OverridePayload {
  type: AvailabilityOverrideType;
  startDate: string;
  endDate: string;
  timezone: string;
  timeFrames?: TimeFrameInterface[];
  excludedDates?: string[];
}

export interface AvailabilityResult {
  ok: boolean;
  /** The server's message on failure, if it sent one (web shows error.error.message first). */
  message: string | null;
}

/** Port of apps/web/src/app/features/mentor/services/availability.service.ts (management calls). */
@Injectable({ providedIn: 'root' })
export class AvailabilityService {
  private readonly api = inject(ApiClient);
  private readonly session = inject(AuthSessionStore);

  /** Rejects with a message (improvement: web silently shows an empty schedule). */
  async get(): Promise<MentorAvailability> {
    try {
      const result = await this.api.get<ApiResponse<MentorAvailability>>(API_ENDPOINTS.user.availability(this.userId()), {
        auth: true,
      });
      const data = result.data;
      return {
        sessionDurationMinutes: data?.sessionDurationMinutes || SESSION_DURATION_MINUTES,
        availability: data?.availability ?? [],
        availabilityTimezone: data?.availabilityTimezone || 'UTC',
        availabilityOverrides: data?.availabilityOverrides ?? [],
      };
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }

  addSlot(day: DaysInWeek, frame: TimeFrameInterface, availabilityTimezone: string): Promise<AvailabilityResult> {
    return this.call(() =>
      this.api.postJson(
        API_ENDPOINTS.user.availabilitySlot(this.userId()),
        { day, timeFrames: [frame], availabilityTimezone },
        { auth: true },
      ),
    );
  }

  /** Full replace (web "Edit day"). The PUT DTO requires sessionDurationMinutes. */
  replaceAll(availability: UserAvailabilityInterface[], availabilityTimezone: string): Promise<AvailabilityResult> {
    return this.call(() =>
      this.api.putJson(
        API_ENDPOINTS.user.availability(this.userId()),
        { availability, sessionDurationMinutes: SESSION_DURATION_MINUTES, availabilityTimezone },
        { auth: true },
      ),
    );
  }

  /** `timeFrameIndex` refers to the day's frames sorted by start (server order). */
  updateFrame(day: DaysInWeek, timeFrameIndex: number, timeFrame: TimeFrameInterface, availabilityTimezone: string): Promise<AvailabilityResult> {
    return this.call(() =>
      this.api.patchJson(
        API_ENDPOINTS.user.availabilitySlot(this.userId()),
        { day, timeFrameIndex, timeFrame, availabilityTimezone },
        { auth: true },
      ),
    );
  }

  /** Without an index the whole day is removed. */
  deleteSlot(day: DaysInWeek, timeFrameIndex?: number): Promise<AvailabilityResult> {
    const body = timeFrameIndex === undefined ? { day } : { day, timeFrameIndex };
    return this.call(() => this.api.delete(API_ENDPOINTS.user.availabilitySlot(this.userId()), { auth: true }, body));
  }

  addOverride(payload: OverridePayload): Promise<AvailabilityResult> {
    return this.call(() => this.api.postJson(API_ENDPOINTS.user.availabilityOverride(this.userId()), payload, { auth: true }));
  }

  updateOverride(id: string, payload: OverridePayload): Promise<AvailabilityResult> {
    return this.call(() => this.api.patchJson(API_ENDPOINTS.user.availabilityOverride(this.userId(), id), payload, { auth: true }));
  }

  deleteOverride(id: string): Promise<AvailabilityResult> {
    return this.call(() => this.api.delete(API_ENDPOINTS.user.availabilityOverride(this.userId(), id), { auth: true }));
  }

  private userId(): string {
    return this.session.session()?.user.id ?? '';
  }

  private async call(request: () => Promise<unknown>): Promise<AvailabilityResult> {
    try {
      await request();
      return { ok: true, message: null };
    } catch (error) {
      const message = isApiError(error) && error.status !== 401 && error.serverMessage ? error.serverMessage : null;
      return { ok: false, message };
    }
  }
}
