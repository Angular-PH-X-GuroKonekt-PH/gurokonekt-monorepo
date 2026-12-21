import { BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';

export type BookingActionId =
  | 'details'
  | 'mentee-cancel'
  | 'join'
  | 'review'
  | 'update'
  | 'approve'
  | 'reject'
  | 'mentor-cancel'
  | 'complete';

export interface BookingActionItem {
  id: BookingActionId;
  /** Exact web menu label. */
  label: string;
  destructive?: boolean;
}

interface ActionInput {
  status: BookingStatus | string;
  sessionDateTime: Date | string;
  sessionLink?: string | null;
}

/**
 * The web ⋯ menu items, in web order, for one booking.
 * Mentee: mentee-bookings-table.html; mentor: mentor-bookings-table.html.
 * `reviewed` hides "Add review" (mobile improvement; web always shows it).
 */
export function bookingActionsFor(
  viewer: 'mentee' | 'mentor',
  booking: ActionInput,
  options: { now?: number; reviewed?: boolean } = {},
): BookingActionItem[] {
  const status = booking.status;
  const items: BookingActionItem[] = [{ id: 'details', label: 'View details' }];

  if (viewer === 'mentee') {
    if (status === BookingStatus.PENDING) items.push({ id: 'mentee-cancel', label: 'Cancel request', destructive: true });
    if (status === BookingStatus.APPROVED && booking.sessionLink) items.push({ id: 'join', label: 'Join session' });
    if (status === BookingStatus.COMPLETED && !options.reviewed) items.push({ id: 'review', label: 'Add review' });
    return items;
  }

  if (status === BookingStatus.PENDING || status === BookingStatus.APPROVED) items.push({ id: 'update', label: 'Update' });
  if (status === BookingStatus.PENDING) {
    items.push({ id: 'approve', label: 'Approve' }, { id: 'reject', label: 'Reject', destructive: true });
  }
  if (status === BookingStatus.APPROVED) items.push({ id: 'mentor-cancel', label: 'Cancel', destructive: true });
  const sessionTime = new Date(booking.sessionDateTime).getTime();
  if (status === BookingStatus.APPROVED && sessionTime <= (options.now ?? Date.now())) {
    items.push({ id: 'complete', label: 'Mark as completed' });
  }
  return items;
}
