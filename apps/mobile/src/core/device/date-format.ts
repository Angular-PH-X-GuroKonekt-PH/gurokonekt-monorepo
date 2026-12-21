import { getDeviceTimezone } from './device-timezone';

/**
 * Date/time strings matching the web's formatDateInTimezone / formatTimeInTimezone
 * (lib/utils timezone.utils.ts, en-US). Those use Intl, which NativeScript's
 * Android runtime doesn't ship, so this formats with the platform's own APIs.
 */
export type DatePattern =
  /** "Mar 5, 2026" */
  | 'MMM d, yyyy'
  /** "3:30 PM" */
  | 'h:mm a'
  /** "March 5, 2026" (Angular "MMMM d, y") */
  | 'MMMM d, yyyy'
  /** "Monday" */
  | 'EEEE'
  /** "2026-03-05" (date input value) */
  | 'yyyy-MM-dd'
  /** "14:30" (time input value) */
  | 'HH:mm'
  /** "Mon" */
  | 'EEE'
  /** "Dec 21" */
  | 'MMM d'
  /** "Mon, Dec 21" */
  | 'EEE, MMM d'
  /** "December 2026" */
  | 'MMMM yyyy';

export function formatInTimezone(value: Date | string | number, pattern: DatePattern, timezone?: string | null): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const zone = timezone || getDeviceTimezone();

  if (__ANDROID__) {
    const formatter = new java.text.SimpleDateFormat(pattern, java.util.Locale.US);
    formatter.setTimeZone(java.util.TimeZone.getTimeZone(zone));
    return formatter.format(new java.util.Date(date.getTime()));
  }
  if (__IOS__) {
    const formatter = NSDateFormatter.new();
    formatter.locale = NSLocale.localeWithLocaleIdentifier('en_US_POSIX');
    formatter.timeZone = NSTimeZone.timeZoneWithName(zone) ?? NSTimeZone.localTimeZone;
    formatter.dateFormat = pattern;
    // en_US_POSIX keeps "AM"/"PM" in English, as the web's en-US output.
    // The iOS runtime marshals a JS Date to NSDate.
    return formatter.stringFromDate(date);
  }
  return date.toISOString();
}

export const formatDate = (value: Date | string | number, timezone?: string | null) =>
  formatInTimezone(value, 'MMM d, yyyy', timezone);

export const formatTime = (value: Date | string | number, timezone?: string | null) =>
  formatInTimezone(value, 'h:mm a', timezone);

/** "09:00" → "9:00 AM" (availability ranges are wall-clock times, no timezone). */
export function formatClockTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}
