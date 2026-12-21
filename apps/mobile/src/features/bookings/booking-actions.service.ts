import { Injectable, ViewContainerRef, inject, signal } from '@angular/core';
import { NotificationService } from '../../core/notifications/notification.service';
import { ModalDialogService } from '@nativescript/angular';
import { Utils } from '@nativescript/core';
import { BookingCardInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import { BookingService } from '../../core/booking/booking.service';
import { ProfileService } from '../../core/profile/profile.service';
import { ToastService } from '../../shared/ui/toast.service';
import { BookingActionId } from './booking-actions';
import { MenteeCancelModalComponent, MenteeReviewModalComponent } from './mentee-modals.component';
import { MentorAction, MentorActionContext, MentorActionModalComponent } from './mentor-action-modal.component';

const MENTOR_ACTIONS: Partial<Record<BookingActionId, MentorAction>> = {
  approve: 'approve',
  update: 'update',
  reject: 'reject',
  'mentor-cancel': 'cancel',
};

/**
 * Runs one booking action (the buttons on the Booking Details screen) and
 * opens its modal. Bumps `changes` when a booking changed so open lists and
 * dashboards can refresh.
 */
@Injectable({ providedIn: 'root' })
export class BookingActionsService {
  private readonly modal = inject(ModalDialogService);
  private readonly bookings = inject(BookingService);
  private readonly profile = inject(ProfileService);
  private readonly toast = inject(ToastService);

  /** Incremented after any successful change. */
  readonly changes = signal(0);
  private readonly notifications = inject(NotificationService);

  /** Resolves true when the booking changed. */
  async run(action: BookingActionId, booking: BookingCardInterface, vcr: ViewContainerRef): Promise<boolean> {
    let changed = false;
    switch (action) {
      case 'details':
        return false;
      case 'join':
        if (booking.sessionLink) Utils.openUrl(booking.sessionLink);
        return false;
      case 'mentee-cancel':
        changed = !!(await this.show(MenteeCancelModalComponent, vcr, booking));
        break;
      case 'review':
        changed = !!(await this.show(MenteeReviewModalComponent, vcr, booking));
        break;
      case 'complete':
        changed = await this.complete(booking);
        break;
      default:
        changed = !!(await this.show(MentorActionModalComponent, vcr, {
          action: MENTOR_ACTIONS[action] as MentorAction,
          booking,
          timezone: this.profile.displayTimezone(),
        } satisfies MentorActionContext));
    }
    if (changed) {
      this.changes.update((n) => n + 1);
      // Approvals, cancellations etc. create notifications (web refreshes them too).
      void this.notifications.refresh();
    }
    return changed;
  }

  /** Web markAsCompleted: runs immediately, no confirmation. */
  private async complete(booking: BookingCardInterface): Promise<boolean> {
    if (new Date(booking.sessionDateTime).getTime() > Date.now()) {
      this.toast.warning('This session can only be marked completed after its scheduled time.');
      return false;
    }
    const result = await this.bookings.complete(booking.id);
    if (result.ok) {
      this.toast.success('Session marked as completed.', 'Success');
      return true;
    }
    this.toast.error(result.message || 'Failed to mark session as completed.', 'Error');
    return false;
  }

  private show(component: unknown, vcr: ViewContainerRef, context: unknown): Promise<unknown> {
    return this.modal.showModal(component as never, {
      viewContainerRef: vcr,
      context,
      fullscreen: __ANDROID__,
      animated: true,
      ios: { presentationStyle: UIModalPresentationStyle.FormSheet },
    });
  }
}
