import type { AvailabilitySlotInstanceInterface } from '@gurokonekt/models/interfaces/user/user.model';
import type { DatePattern } from '../../core/device/date-format';

/**
 * Timezone operations the pure helpers need. The app passes native
 * implementations (no Intl on Android); tests pass fakes.
 */
export interface ZoneOps {
  format(value: Date, pattern: DatePattern, timezone: string): string;
  toUtc(dateKey: string, time: string, timezone: string): Date | null;
  isValid(timezone: string): boolean;
  now(): Date;
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export const capitalize = (value: string) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : '');

/** Web formatTimeTo12Hour: "09:00" → "9:00 AM". */
export function formatTimeTo12Hour(time: string): string {
  const [hourValue, minute] = time.split(':');
  const hour = Number(hourValue);
  if (!Number.isFinite(hour) || !minute) return time;
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
}

/** Web formatAvailabilityLabel: "Monday, 9:00 AM - 12:00 PM". */
export function formatAvailabilityLabel(day: string, from: string, to: string): string {
  return `${capitalize(day)}, ${formatTimeTo12Hour(from)} - ${formatTimeTo12Hour(to)}`;
}

/**
 * Port of web formatAvailabilityForViewer: a weekly frame in the mentor's zone
 * shown in the viewer's zone, on its next occurrence.
 * Same day: "Mon, Jul 20, 9:00 AM - 12:00 PM"; crossing midnight: "Mon, Jul 20, 11:00 PM - Jul 21, 1:00 AM".
 * (The web compares "Mon, Jul 20" with "Jul 20", so it never uses the same-day form; this does.)
 */
export function formatAvailabilityForViewer(
  day: string,
  from: string,
  to: string,
  sourceTimezone: string,
  viewerTimezone: string,
  ops: ZoneOps,
): string {
  if (!ops.isValid(sourceTimezone) || !ops.isValid(viewerTimezone)) return formatAvailabilityLabel(day, from, to);

  const dateKey = nextWeekdayDateKey(day, sourceTimezone, ops);
  const start = dateKey ? ops.toUtc(dateKey, from, sourceTimezone) : null;
  const end = dateKey ? ops.toUtc(dateKey, to, sourceTimezone) : null;
  if (!start || !end) return formatAvailabilityLabel(day, from, to);

  const startDate = ops.format(start, 'EEE, MMM d', viewerTimezone);
  const endDate = ops.format(end, 'MMM d', viewerTimezone);
  const startTime = ops.format(start, 'h:mm a', viewerTimezone);
  const endTime = ops.format(end, 'h:mm a', viewerTimezone);
  return startDate.endsWith(endDate)
    ? `${startDate}, ${startTime} - ${endTime}`
    : `${startDate}, ${startTime} - ${endDate}, ${endTime}`;
}

function nextWeekdayDateKey(day: string, timezone: string, ops: ZoneOps): string | null {
  const targetIndex = WEEKDAYS.indexOf(day.toLowerCase());
  if (targetIndex < 0) return null;
  const todayKey = ops.format(ops.now(), 'yyyy-MM-dd', timezone);
  const current = new Date(`${todayKey}T00:00:00.000Z`);
  current.setUTCDate(current.getUTCDate() + ((targetIndex - current.getUTCDay() + 7) % 7));
  return current.toISOString().slice(0, 10);
}

export interface BookingDateOption {
  /** "yyyy-MM-dd" in the display timezone. */
  dateKey: string;
  day: string;
  dayLabel: string;
  dateLabel: string;
  timeFrames: Array<{ from: string; to: string; start: string; end: string }>;
}

export const BOOKING_DATE_RANGE_DAYS = 90;

/**
 * Port of web buildAvailableBookingDatesFromSlots: drop past slots, group the
 * server's concrete slots by their start date in the display timezone.
 */
export function buildAvailableBookingDates(
  slots: AvailabilitySlotInstanceInterface[],
  timezone: string,
  ops: ZoneOps,
): BookingDateOption[] {
  const grouped = new Map<string, BookingDateOption>();
  const now = ops.now().getTime();

  for (const slot of slots) {
    const start = new Date(slot.start);
    if (start.getTime() <= now) continue;
    const end = new Date(slot.end);
    const dateKey = ops.format(start, 'yyyy-MM-dd', timezone);
    const entry = grouped.get(dateKey) ?? {
      dateKey,
      day: ops.format(start, 'EEEE', timezone).toLowerCase(),
      dayLabel: ops.format(start, 'EEE', timezone),
      dateLabel: ops.format(start, 'MMM d', timezone),
      timeFrames: [],
    };
    entry.timeFrames.push({
      from: ops.format(start, 'HH:mm', timezone),
      to: ops.format(end, 'HH:mm', timezone),
      start: String(slot.start),
      end: String(slot.end),
    });
    grouped.set(dateKey, entry);
  }

  return [...grouped.values()].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

/** Web getBookingSlotKey: start minute in UTC. */
export const bookingSlotKey = (value: Date | string) => new Date(value).toISOString().slice(0, 16);

/** One month of a Sunday-first calendar: null for leading/trailing blanks, else "yyyy-MM-dd". */
export function buildMonthGrid(year: number, month: number): Array<string | null> {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: Array<string | null> = Array.from({ length: first.getUTCDay() }, () => null);
  for (let day = 1; day <= days; day++) {
    cells.push(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** "yyyy-MM" key arithmetic for month navigation. */
export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}
