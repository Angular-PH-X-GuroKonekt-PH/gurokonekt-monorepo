import { Component, NO_ERRORS_SCHEMA, computed, input } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';

/** Web shared bookings-table status colours (-50 background, -700 text, -200 border for details). */
const COLORS: Record<string, { bg: string; fg: string; border: string }> = {
  APPROVED: { bg: '#F0FDF4', fg: '#15803D', border: '#BBF7D0' },
  PENDING: { bg: '#FEFCE8', fg: '#A16207', border: '#FEF08A' },
  COMPLETED: { bg: '#EFF6FF', fg: '#1D4ED8', border: '#BFDBFE' },
  CANCELLED: { bg: '#FEF2F2', fg: '#B91C1C', border: '#FECACA' },
  REJECTED: { bg: '#FEF2F2', fg: '#B91C1C', border: '#FECACA' },
};
const FALLBACK = { bg: '#F3F4F6', fg: '#374151', border: '#E5E7EB' };

/**
 * Booking status pill. `table` = title case like the web table ("Pending");
 * `details` = raw uppercase with a border like the web details drawer ("PENDING").
 */
@Component({
  selector: 'gk-status-pill',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <Label
      [text]="label()"
      class="pill"
      [backgroundColor]="colors().bg"
      [color]="colors().fg"
      [borderColor]="colors().border"
      [borderWidth]="variant() === 'details' ? 1 : 0"
      verticalAlignment="center"
    ></Label>
  `,
  styles: [
    `
      .pill {
        border-radius: 999;
        padding: 3 10;
        font-size: 12;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
    `,
  ],
})
export class StatusPillComponent {
  readonly status = input.required<string>();
  readonly variant = input<'table' | 'details'>('table');

  protected readonly colors = computed(() => COLORS[this.status()] ?? FALLBACK);
  protected readonly label = computed(() => {
    const status = this.status();
    return this.variant() === 'details' ? status : status.charAt(0) + status.slice(1).toLowerCase();
  });
}
