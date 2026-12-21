import { Component, NO_ERRORS_SCHEMA, ViewContainerRef, computed, inject, input, output, signal } from '@angular/core';
import { ModalDialogService, NativeScriptCommonModule } from '@nativescript/angular';
import type { DaysInWeek, TimeFrameInterface, UserAvailabilityInterface } from '@gurokonekt/models/interfaces/user/user.model';
import { formatClockTime } from '../../../core/device/date-format';
import { IconComponent } from '../../../shared/ui/icon.component';
import { ToastService } from '../../../shared/ui/toast.service';
import { splitAvailabilityFrame, timeToMinutes, validateAvailabilityFrames } from '../availability.util';
import {
  AvailabilitySlotContext,
  AvailabilitySlotModalComponent,
  AvailabilitySlotResult,
  WEEK_DAYS,
  titleCase,
} from './availability-slot-modal.component';

const SESSION_MINUTES = 60;

type Schedule = Record<DaysInWeek, TimeFrameInterface[]>;

/**
 * Web mentor-weekly-availability + availability-table (setup mode), laid out
 * as one card per weekday instead of a table. Emits the enabled days only.
 */
@Component({
  selector: 'gk-weekly-availability',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout>
      <GridLayout columns="*, auto" rows="auto" class="mb-4">
        <Label col="0" text="Weekly Availability" class="text-lg font-bold text-gray-900" verticalAlignment="center"></Label>
        <Button col="1" text="+ Add Availability" class="add-button" (tap)="openAdd()"></Button>
      </GridLayout>

      @for (day of days; track day) {
        <StackLayout class="day-card">
          <GridLayout columns="auto, *, auto, auto" rows="auto" (tap)="toggleExpanded(day)">
            <gk-icon col="0" [name]="expanded()[day] ? 'chevron-down' : 'chevron-right'" color="#6B7280" [size]="16"></gk-icon>
            <StackLayout col="1" orientation="horizontal" class="ml-2" verticalAlignment="center">
              <Label [text]="titleCase(day)" class="text-base font-semibold text-gray-900" verticalAlignment="center"></Label>
              @if (schedule()[day].length) {
                <Label text="Recurring" class="recurring ml-2" verticalAlignment="center"></Label>
              }
            </StackLayout>
            <Label
              col="2"
              [text]="schedule()[day].length + (schedule()[day].length === 1 ? ' slot' : ' slots')"
              class="text-sm mr-2"
              [class.text-gray-400]="!schedule()[day].length"
              [class.text-gray-700]="schedule()[day].length"
              verticalAlignment="center"
            ></Label>
            @if (schedule()[day].length) {
              <StackLayout col="3" orientation="horizontal">
                <GridLayout width="36" height="36" accessibilityLabel="Edit availability" (tap)="openEditDay(day)">
                  <gk-icon name="pencil-square" color="#2563EB" [size]="18"></gk-icon>
                </GridLayout>
                <GridLayout width="36" height="36" accessibilityLabel="Delete availability" (tap)="deleteDay(day)">
                  <gk-icon name="trash" color="#EF4444" [size]="18"></gk-icon>
                </GridLayout>
              </StackLayout>
            } @else {
              <Label col="3" text="No actions" class="text-xs text-gray-400" verticalAlignment="center"></Label>
            }
          </GridLayout>

          @if (expanded()[day] && schedule()[day].length) {
            <StackLayout class="ranges">
              @for (frame of schedule()[day]; track $index; let i = $index) {
                <GridLayout columns="*, auto, auto" rows="auto" class="range-row">
                  <Label col="0" [text]="rangeLabel(frame)" class="text-sm text-gray-700" verticalAlignment="center"></Label>
                  <GridLayout col="1" width="36" height="36" accessibilityLabel="Edit this time frame" (tap)="openEditRange(day, i)">
                    <gk-icon name="pencil-square" color="#2563EB" [size]="16"></gk-icon>
                  </GridLayout>
                  <GridLayout col="2" width="36" height="36" accessibilityLabel="Delete this time frame" (tap)="deleteRange(day, i)">
                    <gk-icon name="trash" color="#EF4444" [size]="16"></gk-icon>
                  </GridLayout>
                </GridLayout>
              }
            </StackLayout>
          }
        </StackLayout>
      }

      <GridLayout columns="auto, *" rows="auto" class="info-box mt-4">
        <gk-icon col="0" name="alert-info" color="#2563EB" [size]="20" verticalAlignment="top"></gk-icon>
        <Label col="1" text="Please select at least one day and time slot for mentor sessions." class="text-sm text-blue-800 ml-3" textWrap="true"></Label>
      </GridLayout>
    </StackLayout>
  `,
  styles: [
    `
      .add-button {
        border-radius: 8;
        background-color: #f97316;
        color: #ffffff;
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        padding: 8 14;
        min-height: 40;
      }
      .day-card {
        border-radius: 12;
        border-width: 1;
        border-color: #e5e7eb;
        background-color: #ffffff;
        padding: 12;
        margin-bottom: 8;
      }
      .recurring {
        border-radius: 999;
        background-color: #eff6ff;
        color: #1d4ed8;
        font-size: 11;
        padding: 2 8;
      }
      .ranges {
        margin-top: 8;
        padding-top: 4;
        border-top-width: 1;
        border-top-color: #f3f4f6;
      }
      .range-row {
        padding-left: 24;
      }
      .info-box {
        border-radius: 12;
        border-width: 2;
        border-color: #bfdbfe;
        background-color: #eff6ff;
        padding: 14;
      }
    `,
  ],
})
export class WeeklyAvailabilityComponent {
  private readonly modal = inject(ModalDialogService);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly toast = inject(ToastService);

  readonly value = input<UserAvailabilityInterface[]>([]);
  readonly changed = output<UserAvailabilityInterface[]>();

  protected readonly days = WEEK_DAYS;
  protected readonly titleCase = titleCase;
  protected readonly expanded = signal<Partial<Record<DaysInWeek, boolean>>>({});

  protected readonly schedule = computed<Schedule>(() => {
    const schedule = Object.fromEntries(WEEK_DAYS.map((day) => [day, [] as TimeFrameInterface[]])) as Schedule;
    for (const entry of this.value()) schedule[entry.day] = [...entry.timeFrames];
    return schedule;
  });

  protected rangeLabel(frame: TimeFrameInterface): string {
    return `${formatClockTime(frame.from)} - ${formatClockTime(frame.to)}`;
  }

  protected toggleExpanded(day: DaysInWeek): void {
    this.expanded.update((state) => ({ ...state, [day]: !state[day] }));
  }

  protected async openAdd(): Promise<void> {
    const result = await this.openModal({ mode: 'add', day: WEEK_DAYS[0], from: '09:00', to: '10:00', lockDay: false });
    if (!result) return;
    // Adding to a day appends to its ranges.
    this.apply(result.day, [...this.schedule()[result.day], ...this.split(result)], result.day);
  }

  protected async openEditDay(day: DaysInWeek): Promise<void> {
    const frames = this.schedule()[day];
    const result = await this.openModal({
      mode: 'edit',
      day,
      from: frames[0]?.from ?? '09:00',
      to: frames[frames.length - 1]?.to ?? '10:00',
      lockDay: true,
    });
    if (!result) return;
    // Editing a day replaces all of its ranges.
    this.apply(day, this.split(result), day);
  }

  protected async openEditRange(day: DaysInWeek, index: number): Promise<void> {
    const frame = this.schedule()[day][index];
    const result = await this.openModal({ mode: 'edit', day, from: frame.from, to: frame.to, lockDay: true });
    if (!result) return;
    const frames = [...this.schedule()[day]];
    frames.splice(index, 1, ...this.split(result));
    this.apply(day, frames, day);
  }

  protected deleteDay(day: DaysInWeek): void {
    this.emit({ ...this.schedule(), [day]: [] });
  }

  /** Deleting the last range turns the day off. */
  protected deleteRange(day: DaysInWeek, index: number): void {
    this.emit({ ...this.schedule(), [day]: this.schedule()[day].filter((_, i) => i !== index) });
  }

  private split(result: NonNullable<AvailabilitySlotResult>): TimeFrameInterface[] {
    return splitAvailabilityFrame({ from: result.from, to: result.to }, SESSION_MINUTES);
  }

  /** Validate the day's resulting ranges with the web rules, then save them. */
  private apply(day: DaysInWeek, frames: TimeFrameInterface[], expand: DaysInWeek): void {
    const error = validateAvailabilityFrames(frames, SESSION_MINUTES);
    if (error) {
      this.toast.warning(error);
      return;
    }
    const sorted = [...frames].sort((a, b) => timeToMinutes(a.from) - timeToMinutes(b.from));
    this.emit({ ...this.schedule(), [day]: sorted });
    this.expanded.update((state) => ({ ...state, [expand]: true }));
  }

  private emit(schedule: Schedule): void {
    this.changed.emit(
      WEEK_DAYS.filter((day) => schedule[day].length).map((day) => ({ day, timeFrames: schedule[day] })),
    );
  }

  private async openModal(context: AvailabilitySlotContext): Promise<AvailabilitySlotResult> {
    const result = await this.modal.showModal(AvailabilitySlotModalComponent, {
      viewContainerRef: this.viewContainerRef,
      context,
      fullscreen: __ANDROID__,
      animated: true,
      ios: { presentationStyle: UIModalPresentationStyle.FormSheet },
    });
    return (result as AvailabilitySlotResult | undefined) ?? null;
  }
}
