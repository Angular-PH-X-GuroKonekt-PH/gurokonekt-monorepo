import {
  bookingIdFor,
  filterNotifications,
  notificationLook,
  sortNotifications,
  upsertNotification,
} from './notification.helpers';

const n = (id: string, status: string, createdAt: string, type = 'BOOKING', referenceId?: string) => ({
  id,
  status,
  createdAt,
  type,
  referenceId,
});

describe('notification helpers', () => {
  const items = [
    n('a', 'UNREAD', '2026-12-01T10:00:00Z'),
    n('b', 'READ', '2026-12-03T10:00:00Z'),
    n('c', 'DELETED', '2026-12-04T10:00:00Z'),
  ];

  it('sorts newest first and drops deleted', () => {
    expect(sortNotifications(items).map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('filters by tab', () => {
    expect(filterNotifications(items, 'Unread').map((i) => i.id)).toEqual(['a']);
    expect(filterNotifications(items, 'Read').map((i) => i.id)).toEqual(['b']);
    expect(filterNotifications(items, 'All')).toHaveLength(3);
  });

  it('upserts and keeps order', () => {
    const list = sortNotifications(items);
    expect(upsertNotification(list, n('a', 'READ', '2026-12-01T10:00:00Z')).map((i) => `${i.id}:${i.status}`)).toEqual([
      'b:READ',
      'a:READ',
    ]);
    expect(upsertNotification(list, n('d', 'UNREAD', '2026-12-05T10:00:00Z'))[0].id).toBe('d');
  });

  it('opens a booking only for booking and session types with a reference', () => {
    expect(bookingIdFor(n('x', 'UNREAD', '', 'BOOKING', 'b1'))).toBe('b1');
    expect(bookingIdFor(n('x', 'UNREAD', '', 'SESSION', 'b2'))).toBe('b2');
    expect(bookingIdFor(n('x', 'UNREAD', '', 'ANNOUNCEMENT', 'a1'))).toBeNull();
    expect(bookingIdFor(n('x', 'UNREAD', '', 'BOOKING'))).toBeNull();
  });

  it('labels types like the web, raw name for unknown ones', () => {
    expect(notificationLook('SESSION').label).toBe('Session');
    expect(notificationLook('OTHER').label).toBe('OTHER');
  });
});
