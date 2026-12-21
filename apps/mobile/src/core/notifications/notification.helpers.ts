/**
 * Pure rules behind the notifications panel, ported from the web navbar and
 * apps/web/src/app/shared/utils/notification-display.util.ts.
 */

export type NotificationFilter = 'All' | 'Unread' | 'Read';
export const NOTIFICATION_FILTERS: NotificationFilter[] = ['All', 'Unread', 'Read'];
/** Web NOTIFICATION_PREVIEW_LIMIT: 5 shown, "Show older" adds 5 more. */
export const NOTIFICATION_PAGE_SIZE = 5;

export interface NotificationLike {
  id: string;
  type: string;
  status: string;
  referenceId?: string | null;
  createdAt: Date | string;
}

export interface NotificationLook {
  label: string;
  icon: string;
  /** Icon tile: background, icon colour, ring. */
  tile: { bg: string; fg: string; ring: string };
  /** Type pill: background, text, border. */
  pill: { bg: string; fg: string; border: string };
}

const LOOKS: Record<string, NotificationLook> = {
  BOOKING: {
    label: 'Booking',
    icon: 'book-open',
    tile: { bg: '#FFF7ED', fg: '#EA580C', ring: '#FFEDD5' },
    pill: { bg: '#FFF7ED', fg: '#C2410C', border: '#FED7AA' },
  },
  SESSION: {
    label: 'Session',
    icon: 'calendar-days',
    tile: { bg: '#EFF6FF', fg: '#1D4ED8', ring: '#DBEAFE' },
    pill: { bg: '#EFF6FF', fg: '#1D4ED8', border: '#BFDBFE' },
  },
  MESSAGE: {
    label: 'Message',
    icon: 'chat-bubble-left-right',
    tile: { bg: '#ECFDF5', fg: '#047857', ring: '#D1FAE5' },
    pill: { bg: '#ECFDF5', fg: '#047857', border: '#A7F3D0' },
  },
  ANNOUNCEMENT: {
    label: 'Announcement',
    icon: 'bell',
    tile: { bg: '#F5F3FF', fg: '#6D28D9', ring: '#EDE9FE' },
    pill: { bg: '#F5F3FF', fg: '#6D28D9', border: '#DDD6FE' },
  },
};

/** Unknown types show their raw name in slate (web default). */
export function notificationLook(type: string): NotificationLook {
  return (
    LOOKS[type] ?? {
      label: type,
      icon: 'bell',
      tile: { bg: '#F8FAFC', fg: '#334155', ring: '#E2E8F0' },
      pill: { bg: '#F8FAFC', fg: '#334155', border: '#E2E8F0' },
    }
  );
}

export function filterNotifications<T extends NotificationLike>(items: T[], filter: NotificationFilter): T[] {
  if (filter === 'Unread') return items.filter((n) => n.status === 'UNREAD');
  if (filter === 'Read') return items.filter((n) => n.status === 'READ');
  return items;
}

/** Newest first, DELETED dropped (web upsert + sort). */
export function sortNotifications<T extends NotificationLike>(items: T[]): T[] {
  return items
    .filter((n) => n.status !== 'DELETED')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/** Replace or add one notification, keeping the list sorted. */
export function upsertNotification<T extends NotificationLike>(items: T[], next: T): T[] {
  return sortNotifications([...items.filter((n) => n.id !== next.id), next]);
}

/** Web: only booking and session notifications with a reference open a booking. */
export function bookingIdFor(notification: NotificationLike): string | null {
  const opensBooking = notification.type === 'BOOKING' || notification.type === 'SESSION';
  return opensBooking && notification.referenceId ? notification.referenceId : null;
}
