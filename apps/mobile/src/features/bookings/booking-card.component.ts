import { Component, NO_ERRORS_SCHEMA, computed, input, output } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import type { BookingCardInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import { formatDate, formatTime } from '../../core/device/date-format';
import { FALLBACK_AVATAR } from '../../core/profile/profile.service';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';

export type Counterparty = 'mentor' | 'mentee';

/**
 * One web bookings-table row as a card: counterparty, date & time, status,
 * mentor/mentee notes and the ⋯ actions button.
 */
@Component({
  selector: 'gk-booking-card',
  imports: [NativeScriptCommonModule, StatusPillComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="card bg-white" (tap)="opened.emit(booking())">
      <GridLayout columns="auto, *, auto" rows="auto">
        <Image col="0" [src]="avatar()" width="44" height="44" class="avatar" stretch="aspectFill"></Image>
        <StackLayout col="1" class="ml-3" verticalAlignment="center">
          @if (person(); as p) {
            <Label [text]="p.firstName + ' ' + p.lastName" class="text-sm font-semibold text-gray-900"></Label>
            <Label [text]="roleLabel()" class="text-xs text-gray-500"></Label>
          } @else {
            <Label [text]="roleLabel()" class="text-sm text-gray-500"></Label>
          }
        </StackLayout>
        <Label
          col="2"
          text="⋯"
          class="menu-button"
          accessibilityLabel="Open booking actions"
          verticalAlignment="center"
          (tap)="actions.emit(booking())"
        ></Label>
      </GridLayout>

      <GridLayout columns="*, auto" rows="auto" class="mt-3">
        <StackLayout col="0">
          <Label [text]="date()" class="text-sm font-medium text-gray-900"></Label>
          <Label [text]="time()" class="text-xs text-gray-500"></Label>
        </StackLayout>
        <gk-status-pill col="1" [status]="booking().status" verticalAlignment="center"></gk-status-pill>
      </GridLayout>

      <GridLayout columns="*, 12, *" rows="auto, auto" class="notes mt-3">
        <Label row="0" col="0" text="MENTOR NOTES" class="note-label"></Label>
        <Label row="0" col="2" text="MENTEE NOTES" class="note-label"></Label>
        <Label row="1" col="0" [text]="booking().mentorNotes || '—'" class="note-text" maxLines="2"></Label>
        <Label row="1" col="2" [text]="booking().menteeNotes || '—'" class="note-text" maxLines="2"></Label>
      </GridLayout>
    </StackLayout>
  `,
  styles: [
    `
      .card {
        border-radius: 16;
        border-width: 1;
        border-color: #e5e7eb;
        padding: 14;
        margin-bottom: 12;
      }
      .avatar {
        border-radius: 22;
      }
      .menu-button {
        font-size: 22;
        color: #6b7280;
        padding: 0 8;
      }
      .notes {
        padding-top: 10;
        border-top-width: 1;
        border-top-color: #f3f4f6;
      }
      .note-label {
        font-size: 10;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #9ca3af;
        letter-spacing: 0.06;
      }
      .note-text {
        margin-top: 2;
        font-size: 13;
        color: #4b5563;
      }
    `,
  ],
})
export class BookingCardComponent {
  readonly booking = input.required<BookingCardInterface>();
  /** Who is shown on the card: the mentor (mentee's list) or the mentee (mentor's list). */
  readonly counterparty = input.required<Counterparty>();
  readonly timezone = input<string | null>(null);
  readonly opened = output<BookingCardInterface>();
  readonly actions = output<BookingCardInterface>();

  protected readonly person = computed(() => this.booking()[this.counterparty()] ?? null);
  protected readonly roleLabel = computed(() => (this.counterparty() === 'mentor' ? 'Mentor' : 'Mentee'));
  protected readonly avatar = computed(() => this.person()?.avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR);
  protected readonly date = computed(() => formatDate(this.booking().sessionDateTime, this.timezone()));
  protected readonly time = computed(() => formatTime(this.booking().sessionDateTime, this.timezone()));
}
