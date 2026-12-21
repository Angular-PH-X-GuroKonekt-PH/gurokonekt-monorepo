import {
  AvailabilityOverrideInterface,
  AvailabilityOverrideType,
  DaysInWeek,
  TimeFrameInterface,
} from '@gurokonekt/models/interfaces/user/user.model';
import { BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import { timeToMinutes } from './availability-validation';

/**
 * Pure parts of apps/web/src/app/features/mentor/pages/mentor-manage-availability-page/availability.helpers.ts.
 * Anything timezone-related is injected so it runs without Intl and in tests.
 */

export const WEEK_DAYS_MONDAY_FIRST: DaysInWeek[] = [
  DaysInWeek.Monday,
  DaysInWeek.Tuesday,
  DaysInWeek.Wednesday,
  DaysInWeek.Thursday,
  DaysInWeek.Friday,
  DaysInWeek.Saturday,
  DaysInWeek.Sunday,
];

/** Web: latest custom_hours starting on the date, else latest temporary/unavailable covering it (not excluded). */
export function getAvailabilityOverrideForDate(
  overrides: AvailabilityOverrideInterface[],
  dateKey: string,
): AvailabilityOverrideInterface | null {
  const latest = [...overrides].reverse();
  return (
    latest.find((o) => o.type === AvailabilityOverrideType.CustomHours && o.startDate === dateKey) ??
    latest.find(
      (o) =>
        o.type !== AvailabilityOverrideType.CustomHours &&
        o.startDate <= dateKey &&
        o.endDate >= dateKey &&
        !o.excludedDates?.includes(dateKey),
    ) ??
    null
  );
}

export function isDateRangeFullyExcluded(startDate: string, endDate: string, excludedDates: string[]): boolean {
  const dayCount = Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000) + 1;
  return new Set(excludedDates).size >= dayCount;
}

/** Monday of the week containing a "yyyy-MM-dd" key (pure UTC). */
export function weekStartKey(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  const mondayOffset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - mondayOffset);
  return date.toISOString().slice(0, 10);
}

/** The date of `day` within the week starting on Monday `weekStart`. */
export function dateKeyForDay(weekStart: string, day: DaysInWeek): string {
  const date = new Date(`${weekStart}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + WEEK_DAYS_MONDAY_FIRST.indexOf(day));
  return date.toISOString().slice(0, 10);
}

/** Frames sorted by start, as the API stores them (index-based edits/deletes use this order). */
export function sortFrames(frames: TimeFrameInterface[]): TimeFrameInterface[] {
  return [...frames].sort((a, b) => timeToMinutes(a.from) - timeToMinutes(b.from));
}

/** Web formatTimeRange: "9:00 AM - 10:00 AM". */
export function formatTimeRange(frame: TimeFrameInterface): string {
  const fmt = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
  };
  return `${fmt(frame.from)} - ${fmt(frame.to)}`;
}

export interface BlockingBooking {
  id: string;
  sessionDateTime: Date | string;
  status: BookingStatus | string;
}

export type ToUtc = (dateKey: string, time: string, timezone: string) => Date | null;

/** Web getActiveBookingForFrame (timezone branch): the booking that starts exactly at this frame on this date. */
export function activeBookingForFrame<T extends BlockingBooking>(
  frame: TimeFrameInterface,
  dateKey: string,
  bookings: T[],
  timezone: string,
  toUtc: ToUtc,
): T | null {
  const start = toUtc(dateKey, frame.from, timezone);
  if (!start) return null;
  return bookings.find((b) => new Date(b.sessionDateTime).getTime() === start.getTime()) ?? null;
}

/** Web getBookingSummaryLabel: "2 pending, 1 approved" or "None". */
export function bookingSummaryLabel(statuses: Array<BookingStatus | string>): string {
  if (!statuses.length) return 'None';
  const pending = statuses.filter((s) => s === BookingStatus.PENDING).length;
  const approved = statuses.filter((s) => s === BookingStatus.APPROVED).length;
  const parts: string[] = [];
  if (pending) parts.push(`${pending} pending`);
  if (approved) parts.push(`${approved} approved`);
  return parts.join(', ');
}

/** Web getTimeFrameStatus. */
export function timeFrameStatus(booking: BlockingBooking | null): 'Available' | 'Pending' | 'Approved' {
  if (!booking) return 'Available';
  return booking.status === BookingStatus.APPROVED ? 'Approved' : 'Pending';
}
