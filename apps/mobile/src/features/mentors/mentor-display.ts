import { REGISTRATION_LANGUAGES } from '@gurokonekt/utils';
import type { UserAvailabilityInterface } from '@gurokonekt/models/interfaces/user/user.model';
import { nativeZoneOps } from '../../core/device/zoned-time';
import { capitalize, formatAvailabilityForViewer } from './mentor-time.util';

/** Web getLanguageLabel: code → label, raw value if unknown, fallback when empty. */
export function languageLabel(code: string | null | undefined, fallback = 'Not listed'): string {
  if (!code) return fallback;
  return REGISTRATION_LANGUAGES.find((l) => l.value === code)?.label ?? code;
}

export function availabilityList(raw: unknown): UserAvailabilityInterface[] {
  return Array.isArray(raw) ? (raw as UserAvailabilityInterface[]) : [];
}

/**
 * Web mentor-info-card / profile availability labels, one per time frame,
 * shown in the viewer's timezone. Days without frames show just the day name.
 */
export function availabilityLabels(raw: unknown, sourceTimezone: string, viewerTimezone: string): string[] {
  const labels: string[] = [];
  for (const entry of availabilityList(raw)) {
    const frames = entry.timeFrames ?? [];
    if (!frames.length) {
      labels.push(capitalize(entry.day));
      continue;
    }
    for (const frame of frames) {
      labels.push(
        frame.from && frame.to
          ? formatAvailabilityForViewer(entry.day, frame.from, frame.to, sourceTimezone, viewerTimezone, nativeZoneOps)
          : capitalize(entry.day),
      );
    }
  }
  return labels;
}
