import type { OffsetFn } from './zoned-time-core';

/**
 * Web UserTimezoneService.timezoneMismatch: the profile and device zones show
 * a different wall-clock time right now (same offset counts as the same zone,
 * e.g. Asia/Manila and Asia/Singapore). Unknown zones never prompt.
 */
export function timezonesDiffer(
  profileTimezone: string | null | undefined,
  deviceTimezone: string,
  offsetOf: OffsetFn,
  instantMs = Date.now(),
): boolean {
  if (!profileTimezone || !deviceTimezone) return false;
  const profileOffset = offsetOf(profileTimezone, instantMs);
  const deviceOffset = offsetOf(deviceTimezone, instantMs);
  if (profileOffset === null || deviceOffset === null) return false;
  return profileOffset !== deviceOffset;
}

/** Web getPromptKey: a decision only covers this user, profile zone and device zone. */
export function timezonePromptKey(userId: string, profileTimezone: string, deviceTimezone: string): string {
  return `gurokonekt.timezone-prompt.${userId}:${profileTimezone}:${deviceTimezone}`;
}
