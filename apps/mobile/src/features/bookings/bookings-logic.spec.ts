import { BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import { OffsetFn, localDateTimeToUtcWith } from '../../core/device/zoned-time-core';
import { bookingActionsFor } from './booking-actions';

const HOUR = 3_600_000;

/** America/New_York for 2026: EDT (-4h) from 2026-03-08 07:00Z to 2026-11-01 06:00Z, else EST (-5h). */
const newYork: OffsetFn = (tz, ms) => {
  if (tz !== 'America/New_York') return tz === 'UTC' ? 0 : null;
  const dstStart = Date.UTC(2026, 2, 8, 7);
  const dstEnd = Date.UTC(2026, 10, 1, 6);
  return ms >= dstStart && ms < dstEnd ? -4 * HOUR : -5 * HOUR;
};

describe('localDateTimeToUtcWith (web localDateTimeToUtc port)', () => {
  it('converts a normal wall-clock time', () => {
    expect(localDateTimeToUtcWith('2026-06-15', '14:30', 'America/New_York', newYork)?.toISOString()).toBe(
      '2026-06-15T18:30:00.000Z',
    );
    expect(localDateTimeToUtcWith('2026-01-15', '09:00', 'America/New_York', newYork)?.toISOString()).toBe(
      '2026-01-15T14:00:00.000Z',
    );
  });

  it('returns null for a spring-forward time that does not exist', () => {
    expect(localDateTimeToUtcWith('2026-03-08', '02:30', 'America/New_York', newYork)).toBeNull();
  });

  it('picks the earlier instant for a repeated fall-back time', () => {
    expect(localDateTimeToUtcWith('2026-11-01', '01:30', 'America/New_York', newYork)?.toISOString()).toBe(
      '2026-11-01T05:30:00.000Z',
    );
  });

  it('returns null for an unknown zone or malformed input', () => {
    expect(localDateTimeToUtcWith('2026-06-15', '14:30', 'Mars/Base', newYork)).toBeNull();
    expect(localDateTimeToUtcWith('2026-06-15', '', 'UTC', newYork)).toBeNull();
  });

  it('works for UTC', () => {
    expect(localDateTimeToUtcWith('2026-06-15', '00:00', 'UTC', newYork)?.toISOString()).toBe('2026-06-15T00:00:00.000Z');
  });
});

describe('bookingActionsFor (web ⋯ menus)', () => {
  const now = Date.UTC(2026, 5, 15, 12);
  const past = new Date(now - HOUR);
  const future = new Date(now + HOUR);
  const labels = (...args: Parameters<typeof bookingActionsFor>) => bookingActionsFor(...args).map((a) => a.label);

  it('mentee menus per status', () => {
    expect(labels('mentee', { status: BookingStatus.PENDING, sessionDateTime: future }, { now })).toEqual([
      'View details',
      'Cancel request',
    ]);
    expect(labels('mentee', { status: BookingStatus.APPROVED, sessionDateTime: future, sessionLink: 'https://x' }, { now })).toEqual([
      'View details',
      'Join session',
    ]);
    expect(labels('mentee', { status: BookingStatus.APPROVED, sessionDateTime: future }, { now })).toEqual(['View details']);
    expect(labels('mentee', { status: BookingStatus.COMPLETED, sessionDateTime: past }, { now })).toEqual([
      'View details',
      'Add review',
    ]);
    expect(labels('mentee', { status: BookingStatus.COMPLETED, sessionDateTime: past }, { now, reviewed: true })).toEqual([
      'View details',
    ]);
    expect(labels('mentee', { status: BookingStatus.REJECTED, sessionDateTime: past }, { now })).toEqual(['View details']);
  });

  it('mentor menus per status', () => {
    expect(labels('mentor', { status: BookingStatus.PENDING, sessionDateTime: future }, { now })).toEqual([
      'View details',
      'Update',
      'Approve',
      'Reject',
    ]);
    expect(labels('mentor', { status: BookingStatus.APPROVED, sessionDateTime: future }, { now })).toEqual([
      'View details',
      'Update',
      'Cancel',
    ]);
    expect(labels('mentor', { status: BookingStatus.APPROVED, sessionDateTime: past }, { now })).toEqual([
      'View details',
      'Update',
      'Cancel',
      'Mark as completed',
    ]);
    expect(labels('mentor', { status: BookingStatus.CANCELLED, sessionDateTime: past }, { now })).toEqual(['View details']);
  });
});
