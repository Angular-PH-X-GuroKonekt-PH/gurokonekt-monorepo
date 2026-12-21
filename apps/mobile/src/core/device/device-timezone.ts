import { TIMEZONES } from '@gurokonekt/utils';

/**
 * NativeScript's Android V8 ships without ICU, so the `Intl` global may not exist at all.
 * Referencing it bare throws a ReferenceError, so always go through this.
 */
const intl: typeof Intl | undefined = typeof Intl !== 'undefined' ? Intl : undefined;

export interface TimezoneOption {
  value: string;
  label: string;
}

/** The device's IANA timezone (e.g. "Asia/Manila"), falling back to native APIs, then UTC. */
export function getDeviceTimezone(): string {
  try {
    const zone = intl?.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) return zone;
  } catch {
    // Intl may be limited on some runtimes; fall through to native.
  }
  try {
    if (__IOS__) return NSTimeZone.localTimeZone.name;
    if (__ANDROID__) return java.util.TimeZone.getDefault().getID();
  } catch {
    // ignore
  }
  return 'UTC';
}

/**
 * IANA timezone options labelled like the web form ("Asia/Manila (UTC+08:00)").
 * Uses Intl when the runtime supports it, otherwise the shared TIMEZONES list.
 */
export function getTimezoneOptions(): TimezoneOption[] {
  const supportedValuesOf = (intl as unknown as { supportedValuesOf?: (key: 'timeZone') => string[] } | undefined)
    ?.supportedValuesOf;

  let values: string[] = [];
  try {
    values = supportedValuesOf ? supportedValuesOf('timeZone') : [];
  } catch {
    values = [];
  }

  const all = [...new Set([...values, ...TIMEZONES.map((tz) => tz.value), getDeviceTimezone(), 'UTC'])]
    .filter(Boolean)
    .sort();

  return all.map((value) => ({ value, label: formatTimezoneLabel(value) }));
}

export function formatTimezoneLabel(value: string): string {
  const name = value.replace(/_/g, ' ');
  const offset = getUtcOffset(value);
  return offset ? `${name} (${offset})` : name;
}

function getUtcOffset(timeZone: string): string | null {
  try {
    if (!intl) throw new Error('Intl unavailable');
    const part = new intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName')?.value;
    if (part) return part.replace('GMT', 'UTC');
  } catch {
    // fall through to native
  }
  try {
    let seconds: number | null = null;
    if (__IOS__) seconds = NSTimeZone.timeZoneWithName(timeZone)?.secondsFromGMT ?? null;
    if (__ANDROID__) seconds = java.util.TimeZone.getTimeZone(timeZone).getOffset(Date.now()) / 1000;
    if (seconds === null) return null;
    const sign = seconds < 0 ? '-' : '+';
    const abs = Math.abs(seconds);
    const hours = String(Math.floor(abs / 3600)).padStart(2, '0');
    const minutes = String(Math.floor((abs % 3600) / 60)).padStart(2, '0');
    return `UTC${sign}${hours}:${minutes}`;
  } catch {
    return null;
  }
}
