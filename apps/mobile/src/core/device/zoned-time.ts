import { formatInTimezone } from './date-format';
import { localDateTimeToUtcWith } from './zoned-time-core';

/** The zone's UTC offset at an instant from the platform's tz database; null for an unknown zone. */
export function zoneOffsetMs(timezone: string, instantMs: number): number | null {
  if (__ANDROID__) {
    const zone = java.util.TimeZone.getTimeZone(timezone);
    // Unknown ids silently become GMT on Android.
    if (zone.getID() !== timezone && !/^(UTC|GMT|Etc\/(UTC|GMT))$/.test(timezone)) return null;
    return zone.getOffset(instantMs);
  }
  if (__IOS__) {
    const zone = NSTimeZone.timeZoneWithName(timezone);
    if (!zone) return null;
    return zone.secondsFromGMTForDate(new Date(instantMs)) * 1000;
  }
  return null;
}

/** Web localDateTimeToUtc (lib/utils timezone.utils.ts) without Intl. */
export function localDateTimeToUtc(date: string, time: string, timezone: string): Date | null {
  return localDateTimeToUtcWith(date, time, timezone, zoneOffsetMs);
}

/** Web getDateKeyInTimezone: "2026-03-05". */
export const dateKeyInTimezone = (value: Date | string, timezone: string) => formatInTimezone(value, 'yyyy-MM-dd', timezone);

/** Web formatTimeInputInTimezone: "14:30" (24-hour). */
export const timeInputInTimezone = (value: Date | string, timezone: string) => formatInTimezone(value, 'HH:mm', timezone);

/** Native implementations for the pure helpers in features/mentors/mentor-time.util.ts. */
export const nativeZoneOps = {
  format: (value: Date, pattern: Parameters<typeof formatInTimezone>[1], timezone: string) => formatInTimezone(value, pattern, timezone),
  toUtc: (dateKey: string, time: string, timezone: string) => localDateTimeToUtc(dateKey, time, timezone),
  isValid: (timezone: string) => !!timezone && zoneOffsetMs(timezone, Date.now()) !== null,
  now: () => new Date(),
};
