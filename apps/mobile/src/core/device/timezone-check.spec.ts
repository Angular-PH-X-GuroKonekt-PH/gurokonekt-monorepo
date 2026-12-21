import { timezonePromptKey, timezonesDiffer } from './timezone-check';

const HOUR = 3_600_000;
const offsets: Record<string, number> = {
  'Asia/Manila': 8 * HOUR,
  'Asia/Singapore': 8 * HOUR,
  'America/New_York': -5 * HOUR,
};
const offsetOf = (zone: string) => offsets[zone] ?? null;

describe('timezone check', () => {
  it('prompts when the wall-clock offsets differ', () => {
    expect(timezonesDiffer('Asia/Manila', 'America/New_York', offsetOf)).toBe(true);
  });

  it('treats zones with the same offset as the same', () => {
    expect(timezonesDiffer('Asia/Manila', 'Asia/Singapore', offsetOf)).toBe(false);
  });

  it('never prompts without a valid profile or device zone', () => {
    expect(timezonesDiffer(null, 'Asia/Manila', offsetOf)).toBe(false);
    expect(timezonesDiffer('Mars/Base', 'Asia/Manila', offsetOf)).toBe(false);
    expect(timezonesDiffer('Asia/Manila', 'Nowhere/City', offsetOf)).toBe(false);
  });

  it('keys a decision to user, profile zone and device zone', () => {
    expect(timezonePromptKey('u1', 'Asia/Manila', 'America/New_York')).toBe(
      'gurokonekt.timezone-prompt.u1:Asia/Manila:America/New_York',
    );
  });
});
