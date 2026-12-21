import { Injectable, ViewContainerRef, inject } from '@angular/core';
import { ModalDialogService } from '@nativescript/angular';
import { Dialogs, Utils } from '@nativescript/core';
import { BookingCardInterface, BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import { BookingService } from '../../core/booking/booking.service';
import { ProfileService } from '../../core/profile/profile.service';
import { ReviewService } from '../../core/review/review.service';
import { ToastService } from '../../shared/ui/toast.service';
import { BookingActionId, bookingActionsFor } from './booking-actions';
import { BookingDetailsContext, BookingDetailsModalComponent } from './booking-details-modal.component';
import { MenteeCancelModalComponent, MenteeReviewModalComponent } from './mentee-modals.component';
import { MentorAction, MentorActionContext, MentorActionModalComponent } from './mentor-action-modal.component';

const CANCEL = 'Cancel';

/**
 * Opens the actions menu (native action sheet in place of the web ⋯ dropdown),
 * the details sheet and each action's modal. Resolves true when the booking
 * changed, so the caller can refresh its list.
 */
@Injectable({ providedIn: 'root' })
export class BookingActionsService {
  private readonly modal = inject(ModalDialogService);
  private readonly bookings = inject(BookingService);
  private readonly reviews = inject(ReviewService);
  private readonly profile = inject(ProfileService);
  private readonly toast = inject(ToastService);

  async openMenu(viewer: 'mentee' | 'mentor', booking: BookingCardInterface, vcr: ViewContainerRef): Promise<boolean> {
    const reviewed =
      viewer === 'mentee' && booking.status === BookingStatus.COMPLETED ? await this.reviews.hasReview(booking.id) : false;
    const items = bookingActionsFor(viewer, booking, { reviewed });
    const choice = await Dialogs.action({
      message: 'Booking actions',
      cancelButtonText: CANCEL,
      actions: items.map((item) => item.label),
    });
    const picked = items.find((item) => item.label === choice);
    return picked ? this.run(viewer, picked.id, booking, vcr) : false;
  }

  async showDetails(viewer: 'mentee' | 'mentor', booking: BookingCardInterface, vcr: ViewContainerRef): Promise<void> {
    await this.show(BookingDetailsModalComponent, vcr, {
      booking,
      timezone: this.profile.displayTimezone(),
      viewer,
    } satisfies BookingDetailsContext);
  }

  /** Deep link (?bookingId=): load it (min 600 ms like web) then show details. */
  async showDetailsById(viewer: 'mentee' | 'mentor', bookingId: string, vcr: ViewContainerRef): Promise<void> {
    const [booking] = await Promise.all([this.bookings.getById(bookingId), new Promise((r) => setTimeout(r, 600))]);
    if (!booking) {
      this.toast.error('Unable to load the related booking.');
      return;
    }
    await this.showDetails(viewer, booking, vcr);
  }

  private async run(
    viewer: 'mentee' | 'mentor',
    action: BookingActionId,
    booking: BookingCardInterface,
    vcr: ViewContainerRef,
  ): Promise<boolean> {
    switch (action) {
      case 'details':
        await this.showDetails(viewer, booking, vcr);
        return false;
      case 'join':
        if (booking.sessionLink) Utils.openUrl(booking.sessionLink);
        return false;
      case 'mentee-cancel':
        return !!(await this.show(MenteeCancelModalComponent, vcr, booking));
      case 'review':
        return !!(await this.show(MenteeReviewModalComponent, vcr, booking));
      case 'complete':
        return this.complete(booking);
      default:
        return !!(await this.show(MentorActionModalComponent, vcr, {
          action: MENTOR_ACTIONS[action],
          booking,
          timezone: this.profile.displayTimezone(),
        } satisfies MentorActionContext));
    }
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

const MENTOR_ACTIONS: Partial<Record<BookingActionId, MentorAction>> = {
  approve: 'approve',
  update: 'update',
  reject: 'reject',
  'mentor-cancel': 'cancel',
};
