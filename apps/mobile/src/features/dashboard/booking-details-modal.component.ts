import { Component, NO_ERRORS_SCHEMA, inject } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import { Utils } from '@nativescript/core';
import type { BookingCardInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import { formatDate, formatTime } from '../../core/device/date-format';
import { FALLBACK_AVATAR } from '../../core/profile/profile.service';
import { SessionBadgeComponent } from '../../shared/ui/session-badge.component';

export interface BookingDetailsContext {
  booking: BookingCardInterface;
  timezone: string | null;
}

/** Read-only version of the web mentor "Booking Details" side panel (actions come with the Bookings phase). */
@Component({
  selector: 'gk-booking-details-modal',
  imports: [NativeScriptCommonModule, SessionBadgeComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, *, auto" class="bg-white">
      <Label row="0" text="Booking Details" class="text-xl font-bold text-gray-900 px-5 pt-6 pb-3"></Label>
      <ScrollView row="1">
        <StackLayout class="px-5">
          <GridLayout columns="auto, *, auto" rows="auto" class="mb-5">
            <Image col="0" [src]="avatar" width="48" height="48" class="avatar" stretch="aspectFill"></Image>
            <StackLayout col="1" class="ml-3" verticalAlignment="center">
              <Label [text]="menteeName" class="text-base font-semibold text-gray-900"></Label>
              <Label text="Mentee" class="text-sm text-gray-500"></Label>
            </StackLayout>
            <gk-session-badge col="2" [status]="booking.status" verticalAlignment="center"></gk-session-badge>
          </GridLayout>

          <Label text="Schedule" class="section-title"></Label>
          <Label [text]="formatDate(booking.sessionDateTime, timezone) + ', ' + formatTime(booking.sessionDateTime, timezone)" class="section-body"></Label>

          <Label text="Notes" class="section-title"></Label>
          <Label text="Mentee Notes" class="section-subtitle"></Label>
          <Label [text]="booking.menteeNotes || 'No notes were provided.'" class="section-body" textWrap="true"></Label>

          <Label text="Mentor Notes" class="section-subtitle"></Label>
          <Label [text]="booking.mentorNotes || 'No mentor notes have been added.'" class="section-body" textWrap="true"></Label>

          <Label
            [text]="'Booked by mentee · ' + formatDate(booking.createdAt, timezone) + ', ' + formatTime(booking.createdAt, timezone)"
            class="text-xs text-gray-400 mt-5 mb-4"
          ></Label>
        </StackLayout>
      </ScrollView>
      <GridLayout row="2" columns="*, 12, *" rows="auto" class="px-5 py-4">
        @if (booking.sessionLink) {
          <Button col="0" text="Open session link" class="modal-button modal-primary" (tap)="openLink()"></Button>
        }
        <Button [col]="booking.sessionLink ? 2 : 0" [colSpan]="booking.sessionLink ? 1 : 3" text="Close" class="modal-button modal-secondary" (tap)="close()"></Button>
      </GridLayout>
    </GridLayout>
  `,
  styles: [
    `
      .avatar {
        border-radius: 24;
      }
      .section-title {
        margin-top: 16;
        font-size: 12;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        color: #94a3b8;
      }
      .section-subtitle {
        margin-top: 10;
        font-size: 13;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #475569;
      }
      .section-body {
        margin-top: 4;
        font-size: 14;
        color: #334155;
      }
      .modal-button {
        border-radius: 8;
        min-height: 48;
        font-size: 15;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .modal-primary {
        background-color: #f97316;
        color: #ffffff;
      }
      .modal-secondary {
        background-color: #e5e7eb;
        color: #374151;
      }
    `,
  ],
})
export class BookingDetailsModalComponent {
  private readonly params = inject(ModalDialogParams);
  private readonly context = this.params.context as BookingDetailsContext;
  protected readonly booking = this.context.booking;
  protected readonly timezone = this.context.timezone;
  protected readonly formatDate = formatDate;
  protected readonly formatTime = formatTime;
  protected readonly avatar = this.booking.mentee?.avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR;
  protected readonly menteeName = this.booking.mentee
    ? `${this.booking.mentee.firstName} ${this.booking.mentee.lastName}`
    : 'Mentee';

  protected openLink(): void {
    if (this.booking.sessionLink) Utils.openUrl(this.booking.sessionLink);
  }

  protected close(): void {
    this.params.closeCallback(null);
  }
}
