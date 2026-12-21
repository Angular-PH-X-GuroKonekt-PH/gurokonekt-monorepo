import { Component, NO_ERRORS_SCHEMA, computed, inject } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import { Utils } from '@nativescript/core';
import { BookingCardInterface, BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import { formatDate, formatTime } from '../../core/device/date-format';
import { FALLBACK_AVATAR } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';

export interface BookingDetailsContext {
  booking: BookingCardInterface;
  timezone: string | null;
  /** Mentee sees the mentor (and mentee wording); mentor sees the mentee. */
  viewer: 'mentee' | 'mentor';
}

/** Web booking-details-modal (mentor) and mentee-booking-details-modal, as a sheet. */
@Component({
  selector: 'gk-booking-details-modal',
  imports: [NativeScriptCommonModule, StatusPillComponent, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, *, auto" class="bg-white">
      <GridLayout row="0" columns="*, auto" rows="auto" class="px-5 pt-6 pb-3">
        <Label col="0" text="Booking Details" class="text-xl font-bold text-gray-900" verticalAlignment="center"></Label>
        <GridLayout col="1" width="36" height="36" accessibilityLabel="Close booking details" (tap)="close()">
          <gk-icon name="close" color="#6B7280" [size]="14"></gk-icon>
        </GridLayout>
      </GridLayout>
      <ScrollView row="1">
        <StackLayout class="px-5">
          <GridLayout columns="auto, *, auto" rows="auto" class="mb-5">
            <Image col="0" [src]="avatar" width="48" height="48" class="avatar" stretch="aspectFill"></Image>
            <StackLayout col="1" class="ml-3" verticalAlignment="center">
              <Label [text]="roleLabel.toUpperCase()" class="eyebrow"></Label>
              <Label [text]="name" class="text-base font-semibold text-gray-900"></Label>
            </StackLayout>
            <gk-status-pill col="2" [status]="booking.status" variant="details" verticalAlignment="center"></gk-status-pill>
          </GridLayout>

          <Label text="Schedule" class="section-title"></Label>
          <GridLayout columns="auto, *" rows="auto" class="mt-2">
            <gk-icon col="0" name="calendar-days" color="#F97316" [size]="20" verticalAlignment="top"></gk-icon>
            <StackLayout col="1" class="ml-3">
              <Label [text]="formatDate(booking.sessionDateTime, timezone)" class="text-sm font-medium text-gray-900"></Label>
              <Label [text]="formatTime(booking.sessionDateTime, timezone)" class="text-sm text-gray-600"></Label>
            </StackLayout>
          </GridLayout>

          <Label text="Notes" class="section-title"></Label>
          <StackLayout class="note note-mentee mt-2">
            <Label text="Mentee Notes" class="section-subtitle"></Label>
            <Label [text]="booking.menteeNotes || copy.noMenteeNotes" class="section-body" textWrap="true"></Label>
          </StackLayout>
          <StackLayout class="note note-mentor mt-3">
            <Label text="Mentor Notes" class="section-subtitle"></Label>
            <Label [text]="booking.mentorNotes || copy.noMentorNotes" class="section-body" textWrap="true"></Label>
          </StackLayout>

          <Label [text]="bookedLine" class="text-xs text-gray-400 mt-5 mb-4"></Label>
        </StackLayout>
      </ScrollView>
      <GridLayout row="2" columns="*, 12, *" rows="auto" class="px-5 py-4">
        @if (showLink()) {
          <Button
            col="0"
            text="Open session link"
            class="modal-button"
            [class.modal-primary]="!!booking.sessionLink"
            [class.modal-disabled]="!booking.sessionLink"
            [isEnabled]="!!booking.sessionLink"
            (tap)="openLink()"
          ></Button>
        }
        <Button [col]="showLink() ? 2 : 0" [colSpan]="showLink() ? 1 : 3" text="Close" class="modal-button modal-secondary" (tap)="close()"></Button>
      </GridLayout>
    </GridLayout>
  `,
  styles: [
    `
      .avatar {
        border-radius: 24;
      }
      .eyebrow {
        font-size: 11;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #9ca3af;
        letter-spacing: 0.08;
      }
      .section-title {
        margin-top: 16;
        font-size: 14;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        color: #111827;
      }
      .note {
        border-left-width: 3;
        padding: 4 0 4 12;
      }
      .note-mentee {
        border-left-color: #fb923c;
      }
      .note-mentor {
        border-left-color: #60a5fa;
      }
      .section-subtitle {
        font-size: 13;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #475569;
      }
      .section-body {
        margin-top: 2;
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
      .modal-disabled {
        background-color: #e5e7eb;
        color: #9ca3af;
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

  private readonly person = this.context.viewer === 'mentee' ? this.booking.mentor : this.booking.mentee;
  protected readonly roleLabel = this.context.viewer === 'mentee' ? 'Mentor' : 'Mentee';
  protected readonly avatar = this.person?.avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR;
  protected readonly name = this.person ? `${this.person.firstName} ${this.person.lastName}` : this.roleLabel;

  /** Each web drawer words the empty notes and footer differently. */
  protected readonly copy =
    this.context.viewer === 'mentee'
      ? { noMenteeNotes: 'You did not add notes.', noMentorNotes: 'The mentor has not added notes.' }
      : { noMenteeNotes: 'No notes were provided.', noMentorNotes: 'No mentor notes have been added.' };
  protected readonly bookedLine =
    this.context.viewer === 'mentee'
      ? `Booked ${formatDate(this.booking.createdAt, this.timezone)} at ${formatTime(this.booking.createdAt, this.timezone)}`
      : `Booked by mentee · ${formatDate(this.booking.createdAt, this.timezone)}, ${formatTime(this.booking.createdAt, this.timezone)}`;

  /** Mentor drawer: link button only for APPROVED (disabled without a link). Mentee joins from the actions. */
  protected readonly showLink = computed(
    () => this.context.viewer === 'mentor' && this.booking.status === BookingStatus.APPROVED,
  );

  protected openLink(): void {
    if (this.booking.sessionLink) Utils.openUrl(this.booking.sessionLink);
  }

  protected close(): void {
    this.params.closeCallback(null);
  }
}
