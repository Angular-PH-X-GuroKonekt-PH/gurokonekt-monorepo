import { localDateTimeToUtcWith, OffsetFn } from '../../core/device/zoned-time-core';
import { searchQuery } from '../../core/mentor/search-query';
import type { DatePattern } from '../../core/device/date-format';
import {
  ZoneOps,
  buildAvailableBookingDates,
  buildMonthGrid,
  formatAvailabilityForViewer,
  formatTimeTo12Hour,
  shiftMonth,
} from './mentor-time.util';

const HOUR = 3_600_000;
const OFFSETS: Record<string, number> = { UTC: 0, 'Asia/Manila': 8 * HOUR, 'America/Los_Angeles': -8 * HOUR };
const offset: OffsetFn = (tz) => (tz in OFFSETS ? OFFSETS[tz] : null);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Fixed-offset fake of the native formatter, enough for these patterns. */
function fakeOps(now: Date): ZoneOps {
  return {
    now: () => now,
    isValid: (tz) => tz in OFFSETS,
    toUtc: (key, time, tz) => localDateTimeToUtcWith(key, time, tz, offset),
    format: (value: Date, pattern: DatePattern, tz: string) => {
      const d = new Date(value.getTime() + (OFFSETS[tz] ?? 0));
      const pad = (n: number) => String(n).padStart(2, '0');
      const h = d.getUTCHours();
      const time12 = `${h % 12 || 12}:${pad(d.getUTCMinutes())} ${h >= 12 ? 'PM' : 'AM'}`;
      switch (pattern) {
        case 'yyyy-MM-dd':
          return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
        case 'HH:mm':
          return `${pad(h)}:${pad(d.getUTCMinutes())}`;
        case 'h:mm a':
          return time12;
        case 'EEEE':
          return DAYS[d.getUTCDay()];
        case 'EEE':
          return DAYS[d.getUTCDay()].slice(0, 3);
        case 'MMM d':
          return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
        case 'EEE, MMM d':
          return `${DAYS[d.getUTCDay()].slice(0, 3)}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
        default:
          return d.toISOString();
      }
    },
  };
}

// Sunday 2026-07-19 12:00 UTC
const ops = fakeOps(new Date(Date.UTC(2026, 6, 19, 12)));

describe('formatAvailabilityForViewer (web port)', () => {
  it('shows the next occurrence in the viewer zone (same day)', () => {
    expect(formatAvailabilityForViewer('monday', '09:00', '12:00', 'UTC', 'UTC', ops)).toBe('Mon, Jul 20, 9:00 AM - 12:00 PM');
  });

  it('shows both dates when the range crosses midnight for the viewer', () => {
    // Manila 20:00–22:00 Monday = UTC 12:00–14:00; LA (-8) = 04:00–06:00 Monday
    expect(formatAvailabilityForViewer('monday', '20:00', '23:00', 'Asia/Manila', 'UTC', ops)).toBe(
      'Mon, Jul 20, 12:00 PM - 3:00 PM',
    );
    expect(formatAvailabilityForViewer('monday', '23:00', '23:59', 'UTC', 'Asia/Manila', ops)).toBe(
      'Tue, Jul 21, 7:00 AM - 7:59 AM',
    );
    expect(formatAvailabilityForViewer('monday', '07:00', '10:00', 'Asia/Manila', 'America/Los_Angeles', ops)).toBe(
      'Sun, Jul 19, 3:00 PM - 6:00 PM',
    );
    expect(formatAvailabilityForViewer('monday', '15:00', '18:00', 'Asia/Manila', 'America/Los_Angeles', ops)).toBe(
      'Sun, Jul 19, 11:00 PM - Jul 20, 2:00 AM',
    );
  });

  it('falls back to the plain label for an unknown zone', () => {
    expect(formatAvailabilityForViewer('monday', '09:00', '12:30', 'Mars/Base', 'UTC', ops)).toBe('Monday, 9:00 AM - 12:30 PM');
  });

  it('formats 24h clock times like the web', () => {
    expect(formatTimeTo12Hour('00:05')).toBe('12:05 AM');
    expect(formatTimeTo12Hour('13:30')).toBe('1:30 PM');
  });
});

describe('buildAvailableBookingDates (web port)', () => {
  it('drops past slots and groups by the viewer date', () => {
    const slots = [
      { start: '2026-07-19T10:00:00.000Z', end: '2026-07-19T11:00:00.000Z', timezone: 'UTC' }, // past
      { start: '2026-07-20T15:00:00.000Z', end: '2026-07-20T16:00:00.000Z', timezone: 'UTC' }, // Manila Jul 20 23:00
      { start: '2026-07-20T16:00:00.000Z', end: '2026-07-20T17:00:00.000Z', timezone: 'UTC' }, // Manila Jul 21 00:00
    ];
    const dates = buildAvailableBookingDates(slots as never, 'Asia/Manila', ops);
    expect(dates.map((d) => d.dateKey)).toEqual(['2026-07-20', '2026-07-21']);
    expect(dates[0]).toMatchObject({ day: 'monday', dayLabel: 'Mon', dateLabel: 'Jul 20' });
    expect(dates[0].timeFrames[0]).toMatchObject({ from: '23:00', to: '00:00' });
    expect(dates[1].timeFrames[0]).toMatchObject({ from: '00:00', to: '01:00' });
  });
});

describe('month calendar helpers', () => {
  it('builds a Sunday-first grid padded to whole weeks', () => {
    const grid = buildMonthGrid(2026, 7); // July 2026 starts on Wednesday
    expect(grid.slice(0, 4)).toEqual([null, null, null, '2026-07-01']);
    expect(grid.length % 7).toBe(0);
    expect(grid.filter(Boolean)).toHaveLength(31);
  });

  it('moves across years', () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
});

describe('searchQuery (web GET /search params)', () => {
  it('comma-joins lists and drops blanks', () => {
    expect(
      searchQuery(
        { name: '  ', skills: ['TypeScript', 'Node.js'], expertise: [], availabilityDay: ['monday', 'friday'], language: 'en', minYearsExperience: 3, maxYearsExperience: 5 },
        2,
        10,
      ),
    ).toEqual({
      page: 2,
      limit: 10,
      name: undefined,
      skills: 'TypeScript,Node.js',
      expertise: undefined,
      availabilityDay: 'monday,friday',
      language: 'en',
      minYearsExperience: 3,
      maxYearsExperience: 5,
    });
  });
});
