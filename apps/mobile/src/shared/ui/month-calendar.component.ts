import { Component, NO_ERRORS_SCHEMA, computed, effect, input, output, signal } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { buildMonthGrid, shiftMonth } from '../../features/mentors/mentor-time.util';
import { IconComponent } from './icon.component';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/**
 * The web Book Session FullCalendar month grid: Sunday first, current month
 * days only, navigation limited to [minKey, maxKey], available days in orange,
 * the selected day in navy, everything else faded.
 */
@Component({
  selector: 'gk-month-calendar',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout>
      <GridLayout columns="auto, *, auto" rows="auto" class="mb-3">
        <GridLayout col="0" width="36" height="36" class="nav" [opacity]="canPrev() ? 1 : 0.3" accessibilityLabel="Previous month" (tap)="move(-1)">
          <gk-icon name="chevron-left" color="#172554" [size]="18"></gk-icon>
        </GridLayout>
        <Label col="1" [text]="title()" class="title" verticalAlignment="center"></Label>
        <GridLayout col="2" width="36" height="36" class="nav" [opacity]="canNext() ? 1 : 0.3" accessibilityLabel="Next month" (tap)="move(1)">
          <gk-icon name="chevron-right" color="#172554" [size]="18"></gk-icon>
        </GridLayout>
      </GridLayout>

      <GridLayout columns="*, *, *, *, *, *, *" rows="auto">
        @for (label of weekdays; track label; let i = $index) {
          <Label [col]="i" [text]="label" class="weekday"></Label>
        }
      </GridLayout>

      <GridLayout columns="*, *, *, *, *, *, *" [rows]="rows()">
        @for (key of cells(); track $index; let i = $index) {
          @if (key) {
            <GridLayout [row]="rowOf(i)" [col]="i % 7" class="cell" (tap)="pick(key)">
              <Label
                [text]="dayOf(key)"
                class="day"
                horizontalAlignment="center"
                [class.day-available]="isAvailable(key) && key !== selected()"
                [class.day-selected]="key === selected()"
                [class.day-disabled]="!isAvailable(key) && key !== selected()"
                [accessibilityLabel]="key + (isAvailable(key) ? ', available' : ', unavailable')"
              ></Label>
            </GridLayout>
          }
        }
      </GridLayout>
    </StackLayout>
  `,
  styles: [
    `
      .nav {
        border-radius: 18;
        background-color: #f8fafc;
      }
      .title {
        text-align: center;
        font-size: 16;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        color: #172554;
      }
      .weekday {
        text-align: center;
        font-size: 11;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #94a3b8;
        padding-bottom: 6;
      }
      .cell {
        height: 44;
      }
      .day {
        width: 38;
        height: 38;
        border-radius: 19;
        text-align: center;
        vertical-align: middle;
        font-size: 14;
      }
      .day-available {
        color: #ea580c;
        border-width: 1.5;
        border-color: #fed7aa;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .day-selected {
        background-color: #172554;
        color: #ffffff;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
      }
      .day-disabled {
        color: #94a3b8;
        opacity: 0.35;
      }
    `,
  ],
})
export class MonthCalendarComponent {
  /** "yyyy-MM-dd" range (inclusive) and the enabled days. */
  readonly minKey = input.required<string>();
  readonly maxKey = input.required<string>();
  readonly available = input<ReadonlySet<string>>(new Set());
  readonly selected = input<string | null>(null);
  readonly picked = output<string>();
  /** Tap on an in-range day that has no slots (web shows an inline error). */
  readonly unavailablePicked = output<string>();

  protected readonly weekdays = WEEKDAYS;
  private readonly month = signal<{ year: number; month: number }>({ year: 2000, month: 1 });

  protected readonly cells = computed(() => buildMonthGrid(this.month().year, this.month().month));
  protected readonly rows = computed(() => Array.from({ length: this.cells().length / 7 }, () => 'auto').join(', '));
  protected readonly title = computed(() => `${MONTHS[this.month().month - 1]} ${this.month().year}`);
  private readonly monthKey = computed(() => `${this.month().year}-${String(this.month().month).padStart(2, '0')}`);
  protected readonly canPrev = computed(() => this.monthKey() > this.minKey().slice(0, 7));
  protected readonly canNext = computed(() => this.monthKey() < this.maxKey().slice(0, 7));

  constructor() {
    // Start on the month of the selection, else the first day in range.
    effect(() => {
      const anchor = this.selected() ?? this.minKey();
      const [year, month] = anchor.split('-').map(Number);
      if (year && month && this.month().year === 2000) this.month.set({ year, month });
    });
  }

  protected rowOf(index: number): number {
    return Math.floor(index / 7);
  }

  protected dayOf(key: string): string {
    return String(Number(key.slice(8, 10)));
  }

  protected isAvailable(key: string): boolean {
    return this.inRange(key) && this.available().has(key);
  }

  protected move(delta: number): void {
    if ((delta < 0 && !this.canPrev()) || (delta > 0 && !this.canNext())) return;
    this.month.set(shiftMonth(this.month().year, this.month().month, delta));
  }

  protected pick(key: string): void {
    if (!this.inRange(key)) return;
    if (this.available().has(key)) this.picked.emit(key);
    else this.unavailablePicked.emit(key);
  }

  private inRange(key: string): boolean {
    return key >= this.minKey() && key <= this.maxKey();
  }
}
