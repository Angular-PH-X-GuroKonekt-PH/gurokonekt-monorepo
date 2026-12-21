/**
 * Pure timezone maths, ported from lib/utils timezone.utils.ts but driven by an
 * injected offset lookup instead of Intl (absent on NativeScript Android).
 * `OffsetFn` returns the zone's UTC offset in ms at an instant, or null for an unknown zone.
 */
export type OffsetFn = (timezone: string, instantMs: number) => number | null;

interface Parts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function localParts(instantMs: number, offsetMs: number): Parts {
  const shifted = new Date(instantMs + offsetMs);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/**
 * Wall-clock date ("2026-03-05") + time ("14:30") in an IANA zone → UTC instant.
 * A fall-back time that occurs twice resolves to the earlier instant; a
 * spring-forward time that doesn't exist, or an unknown zone, returns null.
 */
export function localDateTimeToUtcWith(date: string, time: string, timezone: string, offsetOf: OffsetFn): Date | null {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  if ([year, month, day, hour, minute].some((n) => Number.isNaN(n))) return null;

  const target: Parts = { year, month, day, hour, minute };
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);

  const offsets = new Set<number>();
  for (const hours of [-36, -24, -12, 0, 12, 24, 36]) {
    const offset = offsetOf(timezone, wallClockAsUtc + hours * 3_600_000);
    if (offset === null) return null;
    offsets.add(offset);
  }

  const matches = [...offsets]
    .map((offset) => wallClockAsUtc - offset)
    .filter((candidate) => {
      const offset = offsetOf(timezone, candidate);
      if (offset === null) return false;
      const local = localParts(candidate, offset);
      return (Object.keys(target) as (keyof Parts)[]).every((key) => local[key] === target[key]);
    })
    .sort((a, b) => a - b);

  return matches.length ? new Date(matches[0]) : null;
}

/** Web shiftDateKey: move a "yyyy-MM-dd" key by whole days (pure UTC). */
export function shiftDateKey(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
