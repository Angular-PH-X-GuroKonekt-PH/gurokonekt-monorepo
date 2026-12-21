import { Component, NO_ERRORS_SCHEMA, inject, signal } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import type { BookingCardInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import { BookingService } from '../../core/booking/booking.service';
import { REVIEW_MAX_LENGTH, ReviewService } from '../../core/review/review.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { ToastService } from '../../shared/ui/toast.service';

const MODAL_STYLES = `
  .modal-button {
    border-radius: 8;
    min-height: 48;
    font-size: 15;
    font-family: 'Inter-SemiBold', 'Inter';
    font-weight: 600;
  }
  .modal-secondary {
    background-color: #e5e7eb;
    color: #374151;
  }
  .modal-danger {
    background-color: #dc2626;
    color: #ffffff;
  }
  .modal-primary {
    background-color: #f97316;
    color: #ffffff;
  }
`;

/** Web cancel-booking-modal (mentee). Resolves true when the booking was cancelled. */
@Component({
  selector: 'gk-mentee-cancel-modal',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="bg-white p-6">
      <GridLayout columns="*, auto" rows="auto">
        <Label col="0" text="Cancel booking request?" class="text-xl font-bold text-gray-900" textWrap="true"></Label>
        <GridLayout col="1" width="36" height="36" accessibilityLabel="Close modal" [isEnabled]="!submitting()" (tap)="close(false)">
          <gk-icon name="close" color="#6B7280" [size]="14"></gk-icon>
        </GridLayout>
      </GridLayout>
      <GridLayout width="48" height="48" class="warn-circle mt-4" horizontalAlignment="left">
        <Label text="!" class="warn-mark"></Label>
      </GridLayout>
      <Label class="mt-4 text-sm text-gray-600" textWrap="true">
        <FormattedString>
          <Span text="This will cancel your pending session request with "></Span>
          <Span [text]="mentorName" class="font-bold" color="#111827"></Span>
          <Span text="."></Span>
        </FormattedString>
      </Label>
      <GridLayout columns="*, 12, *" rows="auto" class="mt-6">
        <Button col="0" text="Keep booking" class="modal-button modal-secondary" [isEnabled]="!submitting()" (tap)="close(false)"></Button>
        <Button col="2" [text]="submitting() ? 'Cancelling...' : 'Cancel request'" class="modal-button modal-danger" [isEnabled]="!submitting()" (tap)="confirm()"></Button>
      </GridLayout>
    </StackLayout>
  `,
  styles: [
    MODAL_STYLES,
    `
      .warn-circle {
        border-radius: 24;
        background-color: #fee2e2;
      }
      .warn-mark {
        color: #dc2626;
        font-size: 22;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        text-align: center;
        vertical-align: middle;
      }
    `,
  ],
})
export class MenteeCancelModalComponent {
  private readonly params = inject(ModalDialogParams);
  private readonly bookings = inject(BookingService);
  private readonly toast = inject(ToastService);
  private readonly booking = this.params.context as BookingCardInterface;

  protected readonly submitting = signal(false);
  protected readonly mentorName = `${this.booking.mentor?.firstName || 'the mentor'} ${this.booking.mentor?.lastName || ''}`.trim();

  protected async confirm(): Promise<void> {
    this.submitting.set(true);
    const result = await this.bookings.cancelAsMentee(this.booking.id);
    this.submitting.set(false);
    if (result.ok) {
      this.toast.success('Booking request cancelled successfully.', 'Success');
      this.close(true);
    } else {
      this.toast.error(result.message || 'Unable to cancel the booking request.', 'Error');
    }
  }

  protected close(changed: boolean): void {
    this.params.closeCallback(changed);
  }
}

/** Web mentee-review-modal. Resolves true when a review was submitted. */
@Component({
  selector: 'gk-mentee-review-modal',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <ScrollView class="bg-white">
      <StackLayout class="p-6">
        <GridLayout columns="*, auto" rows="auto">
          <Label col="0" [text]="title" class="text-xl font-bold text-gray-900" textWrap="true"></Label>
          <GridLayout col="1" width="36" height="36" accessibilityLabel="Close modal" (tap)="close(false)">
            <gk-icon name="close" color="#6B7280" [size]="14"></gk-icon>
          </GridLayout>
        </GridLayout>
        <Label text="Share your feedback for this completed session." class="mt-2 text-sm text-gray-600" textWrap="true"></Label>

        <Label text="Rating" class="mt-5 text-sm font-semibold text-gray-700"></Label>
        <StackLayout orientation="horizontal" class="mt-2">
          @for (value of [1, 2, 3, 4, 5]; track value) {
            <GridLayout width="44" height="44" [accessibilityLabel]="value + ' star' + (value > 1 ? 's' : '')" (tap)="rating.set(value)">
              <gk-icon name="star-filled" [color]="value <= rating() ? '#F97316' : '#CBD5E1'" [size]="32"></gk-icon>
            </GridLayout>
          }
        </StackLayout>

        <Label text="Comment" class="mt-5 text-sm font-semibold text-gray-700"></Label>
        <TextView
          class="comment mt-2 text-sm text-gray-900"
          hint="Write an optional review..."
          [maxLength]="maxLength"
          [text]="comment()"
          (textChange)="comment.set($event.value)"
        ></TextView>

        <GridLayout columns="*, 12, *" rows="auto" class="mt-6">
          <Button col="0" text="Cancel" class="modal-button modal-secondary" (tap)="close(false)"></Button>
          <Button col="2" [text]="submitting() ? 'Submitting...' : 'Submit Review'" class="modal-button modal-primary" [isEnabled]="!submitting()" (tap)="submit()"></Button>
        </GridLayout>
      </StackLayout>
    </ScrollView>
  `,
  styles: [
    MODAL_STYLES,
    `
      .comment {
        height: 120;
        border-radius: 8;
        border-width: 1;
        border-color: #cbd5e1;
        padding: 8 12;
      }
    `,
  ],
})
export class MenteeReviewModalComponent {
  private readonly params = inject(ModalDialogParams);
  private readonly reviews = inject(ReviewService);
  private readonly toast = inject(ToastService);
  private readonly booking = this.params.context as BookingCardInterface;

  protected readonly maxLength = REVIEW_MAX_LENGTH;
  protected readonly title = this.booking.mentor
    ? `Review ${this.booking.mentor.firstName} ${this.booking.mentor.lastName}`
    : 'Review this mentor';
  protected readonly rating = signal(5);
  protected readonly comment = signal('');
  protected readonly submitting = signal(false);

  protected async submit(): Promise<void> {
    this.submitting.set(true);
    try {
      await this.reviews.create({
        bookingId: this.booking.id,
        rating: this.rating(),
        comment: this.comment().trim() || undefined,
      });
      this.toast.success('Your review has been submitted successfully.', 'Review Submitted');
      this.close(true);
    } catch (error) {
      this.toast.error((error as Error)?.message || 'Unable to submit review.', 'Review Failed');
    } finally {
      this.submitting.set(false);
    }
  }

  protected close(changed: boolean): void {
    this.params.closeCallback(changed);
  }
}
