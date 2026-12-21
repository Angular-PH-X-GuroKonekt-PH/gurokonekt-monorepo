import { Component, NO_ERRORS_SCHEMA, ViewContainerRef, computed, inject, signal } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import { AvailabilityOverrideType, DaysInWeek } from '@gurokonekt/models/interfaces/user/user.model';
import { getTimezoneOptions } from '../../core/device/device-timezone';
import { IconComponent } from '../../shared/ui/icon.component';
import { SelectPickerService } from '../../shared/ui/select-picker.service';
import { WEEK_DAYS, titleCase } from '../profile-setup/components/availability-slot-modal.component';

export type ScheduleType = 'recurring' | AvailabilityOverrideType;

export interface AvailabilitySheetContext {
  title: 'Add Availability' | 'Edit Availability';
  scheduleType: ScheduleType;
  /** Web hides the Schedule type select when editing a recurring day/frame. */
  showScheduleType: boolean;
  day: DaysInWeek;
  lockDay: boolean;
  startDate: string;
  endDate: string;
  timezone: string;
  from: string;
  to: string;
  sessionMinutes: number;
}

export interface AvailabilitySheetResult {
  scheduleType: ScheduleType;
  day: DaysInWeek;
  startDate: string;
  endDate: string;
  timezone: string;
  from: string;
  to: string;
}

const SCHEDULE_TYPES: Array<{ value: ScheduleType; label: string }> = [
  { value: 'recurring', label: 'Repeats weekly' },
  { value: AvailabilityOverrideType.CustomHours, label: 'Custom hours for one date' },
  { value: AvailabilityOverrideType.Temporary, label: 'Temporary availability' },
  { value: AvailabilityOverrideType.Unavailable, label: 'Unavailable' },
];

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12);
};

/**
 * Web availability-slot-modal with schedule options (Manage Availability):
 * schedule type, day or dates, timezone, from/to, notes, Cancel / Save.
 * Resolves with the form values; the page saves them.
 */
@Component({
  selector: 'gk-availability-sheet',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, *, auto" class="bg-white">
      <GridLayout row="0" columns="*, auto" rows="auto" class="px-5 pt-6 pb-3 header">
        <Label col="0" [text]="context.title" class="text-xl font-bold text-gray-900" verticalAlignment="center"></Label>
        <GridLayout col="1" width="36" height="36" accessibilityLabel="Close" (tap)="close(null)">
          <gk-icon name="close" color="#6B7280" [size]="14"></gk-icon>
        </GridLayout>
      </GridLayout>

      <ScrollView row="1">
        <StackLayout class="px-5 pt-4 pb-6">
          @if (context.showScheduleType) {
            <Label text="Schedule type" class="field-label"></Label>
            <FlexboxLayout flexWrap="wrap">
              @for (option of scheduleTypes; track option.value) {
                <Label [text]="option.label" class="chip" [class.chip-on]="option.value === scheduleType()" (tap)="scheduleType.set(option.value)"></Label>
              }
            </FlexboxLayout>
          }

          @if (scheduleType() === 'recurring') {
            <Label text="Day" class="field-label mt-3"></Label>
            <FlexboxLayout flexWrap="wrap" [opacity]="context.lockDay ? 0.6 : 1">
              @for (d of days; track d) {
                <Label [text]="titleCase(d)" class="chip" [class.chip-on]="d === day()" (tap)="!context.lockDay && day.set(d)"></Label>
              }
            </FlexboxLayout>
          } @else if (scheduleType() === customHours) {
            <Label text="Date" class="field-label mt-3"></Label>
            <DatePicker [date]="startPickerDate" (dateChange)="startDate.set(key($event.value))" class="picker"></DatePicker>
          } @else {
            <Label text="Start date" class="field-label mt-3"></Label>
            <DatePicker [date]="startPickerDate" (dateChange)="startDate.set(key($event.value))" class="picker"></DatePicker>
            <Label text="End date" class="field-label mt-3"></Label>
            <DatePicker [date]="endPickerDate" (dateChange)="endDate.set(key($event.value))" class="picker"></DatePicker>
          }

          <Label text="Timezone" class="field-label mt-3"></Label>
          <GridLayout columns="*, auto" rows="44" class="select" (tap)="pickTimezone()">
            <Label col="0" [text]="timezone()" class="text-sm text-gray-900" verticalAlignment="center"></Label>
            <gk-icon col="1" name="chevron-down" color="#6B7280" [size]="16" verticalAlignment="center"></gk-icon>
          </GridLayout>

          @if (scheduleType() !== unavailable) {
            <GridLayout columns="*, 16, *" rows="auto, auto" class="mt-4">
              <Label row="0" col="0" text="From" class="field-label"></Label>
              <Label row="0" col="2" text="To" class="field-label"></Label>
              <TimePicker row="1" col="0" [hour]="fromHour" [minute]="fromMinute" (timeChange)="from.set(time($event.value))"></TimePicker>
              <TimePicker row="1" col="2" [hour]="toHour" [minute]="toMinute" (timeChange)="to.set(time($event.value))"></TimePicker>
            </GridLayout>
          }

          <GridLayout columns="auto, *" rows="auto" class="note mt-4">
            <gk-icon col="0" name="alert-info" color="#2563EB" [size]="18" verticalAlignment="top"></gk-icon>
            <StackLayout col="1" class="ml-2">
              @if (scheduleType() === 'recurring') {
                <Label [text]="'This availability repeats weekly. Each bookable session is ' + context.sessionMinutes + ' min.'" class="text-sm text-blue-800" textWrap="true"></Label>
                <Label text="Each session is 60 minutes." class="text-xs text-blue-800 mt-2" textWrap="true"></Label>
                <Label text="Example: From 8:00 PM to 11:00 PM" class="text-xs text-blue-800" textWrap="true"></Label>
                <Label text="Time slots created:" class="text-xs font-semibold text-blue-800 mt-1"></Label>
                <Label text="8:00 PM – 9:00 PM" class="text-xs text-blue-800"></Label>
                <Label text="9:00 PM – 10:00 PM" class="text-xs text-blue-800"></Label>
                <Label text="10:00 PM – 11:00 PM" class="text-xs text-blue-800"></Label>
              } @else if (scheduleType() === unavailable) {
                <Label text="The recurring schedule will be unavailable for this date range." class="text-sm text-blue-800" textWrap="true"></Label>
              } @else {
                <Label text="These hours replace the recurring schedule for the selected date or range." class="text-sm text-blue-800" textWrap="true"></Label>
              }
            </StackLayout>
          </GridLayout>
        </StackLayout>
      </ScrollView>

      <GridLayout row="2" columns="*, 12, *" rows="auto" class="px-5 py-4 footer">
        <Button col="0" text="Cancel" class="modal-button modal-cancel" (tap)="close(null)"></Button>
        <Button col="2" text="Save" class="modal-button modal-save" (tap)="save()"></Button>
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
      .chip {
        border-radius: 999;
        border-width: 1;
        border-color: #d1d5db;
        padding: 7 12;
        margin: 0 8 8 0;
        font-size: 13;
        color: #374151;
      }
      .chip-on {
        border-color: #f97316;
        background-color: #fff7ed;
        color: #c2410c;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .picker {
        height: 140;
      }
      .select {
        border-radius: 8;
        border-width: 1;
        border-color: #d1d5db;
        padding: 0 12;
      }
      .note {
        border-radius: 8;
        background-color: #eff6ff;
        padding: 12;
      }
      .modal-button {
        border-radius: 8;
        min-height: 48;
        font-size: 15;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .modal-cancel {
        background-color: #ffffff;
        border-width: 1;
        border-color: #d1d5db;
        color: #374151;
      }
      .modal-save {
        background-color: #f97316;
        color: #ffffff;
      }
    `,
  ],
})
export class AvailabilitySheetComponent {
  private readonly params = inject(ModalDialogParams);
  private readonly picker = inject(SelectPickerService);
  private readonly vcr = inject(ViewContainerRef);

  protected readonly context = this.params.context as AvailabilitySheetContext;
  protected readonly scheduleTypes = SCHEDULE_TYPES;
  protected readonly days = WEEK_DAYS;
  protected readonly titleCase = titleCase;
  protected readonly customHours = AvailabilityOverrideType.CustomHours;
  protected readonly unavailable = AvailabilityOverrideType.Unavailable;

  protected readonly scheduleType = signal<ScheduleType>(this.context.scheduleType);
  protected readonly day = signal(this.context.day);
  protected readonly startDate = signal(this.context.startDate);
  protected readonly endDate = signal(this.context.endDate);
  protected readonly timezone = signal(this.context.timezone);
  protected readonly from = signal(this.context.from);
  protected readonly to = signal(this.context.to);

  protected readonly startPickerDate = dateOf(this.context.startDate);
  protected readonly endPickerDate = dateOf(this.context.endDate);
  protected readonly fromHour = Number(this.context.from.split(':')[0]);
  protected readonly fromMinute = Number(this.context.from.split(':')[1]);
  protected readonly toHour = Number(this.context.to.split(':')[0]);
  protected readonly toMinute = Number(this.context.to.split(':')[1]);

  private readonly timezoneOptions = computed(() => getTimezoneOptions());

  protected key(value: Date): string {
    return keyOf(value);
  }

  protected time(value: Date): string {
    return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
  }

  protected async pickTimezone(): Promise<void> {
    const value = await this.picker.pick(this.vcr, {
      title: 'Timezone',
      options: this.timezoneOptions().map((o) => ({ value: o.value, label: o.value, detail: o.label })),
      selected: this.timezone(),
      searchHint: 'Search timezones',
    });
    if (value) this.timezone.set(value);
  }

  protected save(): void {
    this.close({
      scheduleType: this.scheduleType(),
      day: this.day(),
      startDate: this.startDate(),
      endDate: this.endDate(),
      timezone: this.timezone(),
      from: this.from(),
      to: this.to(),
    });
  }

  protected close(result: AvailabilitySheetResult | null): void {
    this.params.closeCallback(result);
  }
}
