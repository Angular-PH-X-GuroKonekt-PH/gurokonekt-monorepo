import { splitAvailabilityFrame, validateAvailabilityFrames } from './availability.util';
import { isTextListValid } from './components/text-list.validation';

describe('availability rules (ported from web)', () => {
  it('splits a range into 60-minute sessions', () => {
    expect(splitAvailabilityFrame({ from: '09:00', to: '12:00' }, 60)).toEqual([
      { from: '09:00', to: '10:00' },
      { from: '10:00', to: '11:00' },
      { from: '11:00', to: '12:00' },
    ]);
  });

  it('keeps a range it cannot split', () => {
    expect(splitAvailabilityFrame({ from: '09:00', to: '09:30' }, 60)).toEqual([{ from: '09:00', to: '09:30' }]);
  });

  it.each([
    [[{ from: '10:00', to: '09:00' }], 'Start time must be before end time.'],
    [[{ from: '09:00', to: '09:30' }], 'Time range must be at least 60 minutes.'],
    [[{ from: '09:00', to: '10:30' }], 'Time range must be divisible into 60-minute sessions.'],
    [
      [
        { from: '09:00', to: '11:00' },
        { from: '10:00', to: '12:00' },
      ],
      'This time slot overlaps another availability slot on the same day.',
    ],
  ])('rejects %j with the web message', (frames, message) => {
    expect(validateAvailabilityFrames(frames, 60)).toBe(message);
  });

  it('accepts back-to-back sessions', () => {
    expect(
      validateAvailabilityFrames(
        [
          { from: '09:00', to: '10:00' },
          { from: '10:00', to: '11:00' },
        ],
        60,
      ),
    ).toBeNull();
  });
});

describe('isTextListValid', () => {
  it('requires one item of at least 2 characters when required', () => {
    expect(isTextListValid([''], true)).toBe(false);
    expect(isTextListValid(['a'], true)).toBe(false);
    expect(isTextListValid(['ab'], true)).toBe(true);
    expect(isTextListValid(['ab', ''], true)).toBe(false);
  });

  it('allows an empty optional list but not short items', () => {
    expect(isTextListValid([''], false)).toBe(true);
    expect(isTextListValid(['a'], false)).toBe(false);
    expect(isTextListValid(['React'], false)).toBe(true);
  });
});
