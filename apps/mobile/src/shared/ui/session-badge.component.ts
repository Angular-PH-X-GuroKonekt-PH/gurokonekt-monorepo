import { Component, NO_ERRORS_SCHEMA, computed, input } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import { IconComponent } from './icon.component';

const STYLES: Partial<Record<BookingStatus, { label: string; icon: string; bg: string; fg: string }>> = {
  [BookingStatus.PENDING]: { label: 'Pending', icon: 'clock', bg: '#FFEDD5', fg: '#C2410C' },
  [BookingStatus.APPROVED]: { label: 'Approved', icon: 'check-mark', bg: '#DBEAFE', fg: '#1D4ED8' },
  [BookingStatus.REJECTED]: { label: 'Rejected', icon: 'alert-circle', bg: '#FEE2E2', fg: '#B91C1C' },
  [BookingStatus.COMPLETED]: { label: 'Completed', icon: 'check-mark', bg: '#DBEAFE', fg: '#1D4ED8' },
  [BookingStatus.CANCELLED]: { label: 'Cancelled', icon: 'alert-circle', bg: '#F3F4F6', fg: '#374151' },
};

/** Web shared/components/session-badge. */
@Component({
  selector: 'gk-session-badge',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    @if (style(); as s) {
      <GridLayout columns="auto, auto" rows="auto" class="badge" [backgroundColor]="s.bg" horizontalAlignment="left" verticalAlignment="center">
        <gk-icon col="0" [name]="s.icon" [color]="s.fg" [size]="14" verticalAlignment="center"></gk-icon>
        <Label col="1" [text]="s.label" class="badge-text ml-1" [color]="s.fg" verticalAlignment="center"></Label>
      </GridLayout>
    }
  `,
  styles: [
    `
      .badge {
        border-radius: 999;
        padding: 4 10;
      }
      .badge-text {
        font-size: 12.8;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
      }
    `,
  ],
})
export class SessionBadgeComponent {
  readonly status = input.required<BookingStatus>();
  protected readonly style = computed(() => STYLES[this.status()]);
}
