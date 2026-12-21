import { AvailabilityOverrideInterface, AvailabilityOverrideType, DaysInWeek } from '@gurokonekt/models/interfaces/user/user.model';
import { BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import { localDateTimeToUtcWith } from '../device/zoned-time-core';
import {
  activeBookingForFrame,
  bookingSummaryLabel,
  dateKeyForDay,
  formatTimeRange,
  getAvailabilityOverrideForDate,
  isDateRangeFullyExcluded,
  sortFrames,
  timeFrameStatus,
  weekStartKey,
} from './availability.helpers';

const override = (o: Partial<AvailabilityOverrideInterface>): AvailabilityOverrideInterface =>
  ({ id: 'x', timezone: 'UTC', timeFrames: [], startDate: '', endDate: '', type: AvailabilityOverrideType.Temporary, ...o }) as AvailabilityOverrideInterface;

describe('formatTimeRange (web cases)', () => {
  it('formats morning, noon-spanning and midnight ranges', () => {
    expect(formatTimeRange({ from: '09:00', to: '10:30' })).toBe('9:00 AM - 10:30 AM');
    expect(formatTimeRange({ from: '11:00', to: '13:00' })).toBe('11:00 AM - 1:00 PM');
    expect(formatTimeRange({ from: '00:00', to: '01:00' })).toBe('12:00 AM - 1:00 AM');
  });
});

describe('isDateRangeFullyExcluded', () => {
  it('is true only when every date is excluded', () => {
    expect(isDateRangeFullyExcluded('2026-07-01', '2026-07-03', ['2026-07-01', '2026-07-02', '2026-07-03'])).toBe(true);
    expect(isDateRangeFullyExcluded('2026-07-01', '2026-07-03', ['2026-07-01', '2026-07-01'])).toBe(false);
  });
});

describe('getAvailabilityOverrideForDate', () => {
  const range = override({ id: 'range', type: AvailabilityOverrideType.Temporary, startDate: '2026-07-01', endDate: '2026-07-10', excludedDates: ['2026-07-05'] });
  const custom = override({ id: 'custom', type: AvailabilityOverrideType.CustomHours, startDate: '2026-07-03', endDate: '2026-07-03' });

  it('prefers exact custom hours over a matching range', () => {
    expect(getAvailabilityOverrideForDate([range, custom], '2026-07-03')?.id).toBe('custom');
  });

  it('returns the matching range on other dates, skipping excluded dates', () => {
    expect(getAvailabilityOverrideForDate([range, custom], '2026-07-04')?.id).toBe('range');
    expect(getAvailabilityOverrideForDate([range, custom], '2026-07-05')).toBeNull();
    expect(getAvailabilityOverrideForDate([range, custom], '2026-07-11')).toBeNull();
  });

  it('lets the latest override win', () => {
    const later = override({ id: 'later', type: AvailabilityOverrideType.Unavailable, startDate: '2026-07-04', endDate: '2026-07-04' });
    expect(getAvailabilityOverrideForDate([range, later], '2026-07-04')?.id).toBe('later');
  });
});

describe('week helpers', () => {
  it('finds the Monday of a week, across a year end', () => {
    expect(weekStartKey('2026-12-21')).toBe('2026-12-21'); // Monday
    expect(weekStartKey('2026-12-27')).toBe('2026-12-21'); // Sunday
    expect(weekStartKey('2027-01-02')).toBe('2026-12-28'); // Saturday
  });

  it('maps weekdays to dates in that week', () => {
    expect(dateKeyForDay('2026-12-28', DaysInWeek.Monday)).toBe('2026-12-28');
    expect(dateKeyForDay('2026-12-28', DaysInWeek.Sunday)).toBe('2027-01-03');
  });
});

describe('frames and bookings', () => {
  it('sorts frames by start like the API', () => {
    expect(sortFrames([{ from: '13:00', to: '14:00' }, { from: '09:00', to: '10:00' }]).map((f) => f.from)).toEqual(['09:00', '13:00']);
  });

  it('matches a booking that starts exactly at the frame in the mentor zone', () => {
    const manila = (tz: string) => (tz === 'Asia/Manila' ? 8 * 3_600_000 : null);
    const toUtc = (key: string, time: string, tz: string) => localDateTimeToUtcWith(key, time, tz, manila);
    const bookings = [
      { id: 'a', sessionDateTime: '2026-12-21T01:00:00.000Z', status: BookingStatus.APPROVED }, // 09:00 Manila
      { id: 'b', sessionDateTime: '2026-12-21T02:30:00.000Z', status: BookingStatus.PENDING },
    ];
    expect(activeBookingForFrame({ from: '09:00', to: '10:00' }, '2026-12-21', bookings, 'Asia/Manila', toUtc)?.id).toBe('a');
    expect(activeBookingForFrame({ from: '10:00', to: '11:00' }, '2026-12-21', bookings, 'Asia/Manila', toUtc)).toBeNull();
  });

  it('summarizes bookings and statuses like the web', () => {
    expect(bookingSummaryLabel([])).toBe('None');
    expect(bookingSummaryLabel([BookingStatus.PENDING, BookingStatus.PENDING, BookingStatus.APPROVED])).toBe('2 pending, 1 approved');
    expect(timeFrameStatus(null)).toBe('Available');
    expect(timeFrameStatus({ id: '1', sessionDateTime: '', status: BookingStatus.PENDING })).toBe('Pending');
    expect(timeFrameStatus({ id: '1', sessionDateTime: '', status: BookingStatus.APPROVED })).toBe('Approved');
  });
});
