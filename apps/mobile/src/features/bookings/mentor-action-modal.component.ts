import { Component, NO_ERRORS_SCHEMA, computed, inject, signal } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import type { BookingCardInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import { BookingService } from '../../core/booking/booking.service';
import { formatDate, formatTime } from '../../core/device/date-format';
import { dateKeyInTimezone, localDateTimeToUtc, timeInputInTimezone } from '../../core/device/zoned-time';
import { IconComponent } from '../../shared/ui/icon.component';
import { ToastService } from '../../shared/ui/toast.service';

export type MentorAction = 'approve' | 'update' | 'reject' | 'cancel';

export interface MentorActionContext {
  action: MentorAction;
  booking: BookingCardInterface;
  /** Display timezone (profile, else device): fields are shown and read in it. */
  timezone: string;
}

const COPY: Record<MentorAction, { title: string; button: string; placeholder: string; success: string; failure: string }> = {
  approve: {
    title: 'Approve Booking',
    button: 'Approve',
    placeholder: 'Add notes or preparation details for the mentee...',
    success: 'Booking approved successfully.',
    failure: 'Failed to approve booking.',
  },
  update: {
    title: 'Update Booking',
    button: 'Update',
    placeholder: 'Add notes or preparation details for the mentee...',
    success: 'Booking updated successfully.',
    failure: 'Failed to update booking.',
  },
  reject: {
    title: 'Reject Booking',
    button: 'Reject',
    placeholder: 'Add a short rejection explanation for the mentee...',
    success: 'Booking rejected successfully.',
    failure: 'Failed to reject booking.',
  },
  cancel: {
    title: 'Cancel Session',
    button: 'Cancel',
    placeholder: 'Add a short cancellation explanation for the mentee...',
    success: 'Session cancelled successfully.',
    failure: 'Failed to cancel session.',
  },
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Web approve-/update-/reject-/cancel-booking-modal in one sheet. Approve and
 * Update edit date, time (in the display timezone) and link; Reject and Cancel
 * show them read-only. Resolves true when the booking changed.
 */
@Component({
  selector: 'gk-mentor-action-modal',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, *, auto" class="bg-white">
      <GridLayout row="0" columns="*, auto" rows="auto" class="px-5 pt-6 pb-3 header">
        <Label col="0" [text]="copy.title" class="text-xl font-bold text-gray-900" verticalAlignment="center"></Label>
        <GridLayout col="1" width="36" height="36" accessibilityLabel="Close modal" [isEnabled]="!submitting()" (tap)="close(false)">
          <gk-icon name="close" color="#6B7280" [size]="14"></gk-icon>
        </GridLayout>
      </GridLayout>

      <ScrollView row="1">
        <StackLayout class="px-5 pt-4">
          @if (editable) {
            <Label text="Session date" class="field-label"></Label>
            <DatePicker [date]="initialDate" (dateChange)="onDate($event.value)" class="picker"></DatePicker>

            <Label [text]="context.action === 'update' ? 'Select time:' : 'Session time'" class="field-label mt-4"></Label>
            <TimePicker [hour]="initialHour" [minute]="initialMinute" (timeChange)="onTime($event.value)" class="picker"></TimePicker>
            <Label [text]="'Times shown in ' + context.timezone" class="helper"></Label>

            <Label text="Session link" class="field-label mt-4"></Label>
            <TextField
              class="input"
              [class.input-error]="linkError()"
              hint="https://meet.google.com/..."
              keyboardType="url"
              autocapitalizationType="none"
              autocorrect="false"
              [text]="link()"
              (textChange)="link.set($event.value)"
            ></TextField>
            @if (linkError()) {
              <Label text="Session link is required." class="text-sm text-red-600 mt-1"></Label>
            }
          } @else {
            <Label text="Session date" class="field-label"></Label>
            <Label [text]="formatDate(context.booking.sessionDateTime, context.timezone)" class="readonly"></Label>
            <Label text="Session time" class="field-label mt-4"></Label>
            <Label [text]="formatTime(context.booking.sessionDateTime, context.timezone)" class="readonly"></Label>
            <Label [text]="'Times shown in ' + context.timezone" class="helper"></Label>
            <Label text="Session link" class="field-label mt-4"></Label>
            <Label [text]="context.booking.sessionLink || 'Not provided'" class="readonly" textWrap="true"></Label>
          }

          <Label text="Mentee Notes" class="field-label mt-4"></Label>
          <Label [text]="context.booking.menteeNotes || 'No notes were provided.'" class="readonly" textWrap="true"></Label>

          <Label text="Mentor Notes" class="field-label mt-4"></Label>
          <TextView
            class="input notes mb-6"
            [hint]="copy.placeholder"
            [text]="notes()"
            (textChange)="notes.set($event.value)"
          ></TextView>
        </StackLayout>
      </ScrollView>

      <GridLayout row="2" columns="*, 12, *" rows="auto" class="px-5 py-4 footer">
        <Button col="0" text="Close" class="modal-button modal-secondary" [isEnabled]="!submitting()" (tap)="close(false)"></Button>
        <GridLayout col="2" class="modal-button" [class.modal-primary]="!danger" [class.modal-danger]="danger" [opacity]="submitting() ? 0.7 : 1" (tap)="submit()">
          @if (submitting()) {
            <ActivityIndicator busy="true" color="#ffffff" width="20" height="20"></ActivityIndicator>
          } @else {
            <Label [text]="copy.button" class="button-text" horizontalAlignment="center" verticalAlignment="center"></Label>
          }
        </GridLayout>
      </GridLayout>
    </GridLayout>
  `,
  styles: [
    `
      .header {
        border-bottom-width: 1;
        border-bottom-color: #f3f4f6;
      }
      .footer {
        border-top-width: 1;
        border-top-color: #f3f4f6;
      }
      .field-label {
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #374151;
        margin-bottom: 6;
      }
      .helper {
        font-size: 12;
        color: #6b7280;
        margin-top: 4;
      }
      .picker {
        height: 140;
      }
      .readonly {
        border-radius: 8;
        background-color: #f9fafb;
        border-width: 1;
        border-color: #e5e7eb;
        padding: 10 12;
        font-size: 14;
        color: #4b5563;
      }
      .input {
        border-radius: 8;
        border-width: 1;
        border-color: #d1d5db;
        padding: 10 12;
        font-size: 14;
        color: #111827;
        background-color: #ffffff;
      }
      .input-error {
        border-color: #ef4444;
      }
      .notes {
        height: 96;
      }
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
      .modal-primary {
        background-color: #f97316;
      }
      .modal-danger {
        background-color: #dc2626;
      }
      .button-text {
        color: #ffffff;
        font-size: 15;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
    `,
  ],
})
export class MentorActionModalComponent {
  private readonly params = inject(ModalDialogParams);
  private readonly bookings = inject(BookingService);
  private readonly toast = inject(ToastService);

  protected readonly context = this.params.context as MentorActionContext;
  protected readonly copy = COPY[this.context.action];
  protected readonly editable = this.context.action === 'approve' || this.context.action === 'update';
  protected readonly danger = this.context.action === 'reject' || this.context.action === 'cancel';
  protected readonly formatDate = formatDate;
  protected readonly formatTime = formatTime;

  // Prefill in the display timezone (web getDateKeyInTimezone / formatTimeInputInTimezone).
  private readonly dateKey = signal(dateKeyInTimezone(this.context.booking.sessionDateTime, this.context.timezone));
  private readonly time = signal(timeInputInTimezone(this.context.booking.sessionDateTime, this.context.timezone));
  protected readonly link = signal(this.context.booking.sessionLink ?? '');
  protected readonly notes = signal(this.context.booking.mentorNotes ?? '');
  protected readonly submitting = signal(false);
  private readonly attempted = signal(false);

  /** The pickers only need a wall-clock value; it's read back as y/m/d and h:m. */
  protected readonly initialDate = (() => {
    const [y, m, d] = this.dateKey().split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 12);
  })();
  protected readonly initialHour = Number(this.time().split(':')[0]) || 9;
  protected readonly initialMinute = Number(this.time().split(':')[1]) || 0;

  /** Web approve modal: inline error once Approve was tapped with a blank link. */
  protected readonly linkError = computed(
    () => this.context.action === 'approve' && this.attempted() && !this.link().trim(),
  );

  protected onDate(value: Date): void {
    this.dateKey.set(`${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`);
  }

  protected onTime(value: Date): void {
    this.time.set(`${pad(value.getHours())}:${pad(value.getMinutes())}`);
  }

  protected async submit(): Promise<void> {
    if (this.submitting()) return;
    const { action, booking } = this.context;
    const mentorNotes = this.notes().trim();

    let result;
    if (this.editable) {
      this.attempted.set(true);
      if (this.linkError()) return;
      if (!this.dateKey() || !this.time()) {
        this.toast.warning('Session date and time are required.');
        return;
      }
      const sessionDateTime = localDateTimeToUtc(this.dateKey(), this.time(), this.context.timezone);
      if (!sessionDateTime) {
        this.toast.warning('That local time does not exist in the selected timezone.');
        return;
      }
      this.submitting.set(true);
      result =
        action === 'approve'
          ? await this.bookings.approve(booking.id, {
              sessionDateTime: sessionDateTime.toISOString(),
              sessionLink: this.link().trim(),
              mentorNotes,
            })
          : await this.bookings.update(booking.id, {
              sessionDateTime: sessionDateTime.toISOString(),
              mentorNotes,
              sessionLink: this.link().trim() || undefined,
            });
    } else {
      this.submitting.set(true);
      result =
        action === 'reject' ? await this.bookings.reject(booking.id, mentorNotes) : await this.bookings.cancel(booking.id, mentorNotes);
    }
    this.submitting.set(false);

    if (result.ok) {
      this.toast.success(this.copy.success, 'Success');
      this.close(true);
    } else {
      // Improvement over web: show the server's reason when it gave one.
      this.toast.error(result.message || this.copy.failure, 'Error');
    }
  }

  protected close(changed: boolean): void {
    this.params.closeCallback(changed);
  }
}
