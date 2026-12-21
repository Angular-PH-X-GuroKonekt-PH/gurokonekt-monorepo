import { Component, NO_ERRORS_SCHEMA, inject, signal } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import { DaysInWeek } from '@gurokonekt/models/interfaces/user/user.model';
import { IconComponent } from '../../../shared/ui/icon.component';

export interface AvailabilitySlotContext {
  mode: 'add' | 'edit';
  day: DaysInWeek;
  from: string;
  to: string;
  /** Editing keeps the day fixed (web disables the Day select). */
  lockDay: boolean;
}

export type AvailabilitySlotResult = { day: DaysInWeek; from: string; to: string } | null;

export const WEEK_DAYS: DaysInWeek[] = [
  DaysInWeek.Monday,
  DaysInWeek.Tuesday,
  DaysInWeek.Wednesday,
  DaysInWeek.Thursday,
  DaysInWeek.Friday,
  DaysInWeek.Saturday,
  DaysInWeek.Sunday,
];

export const titleCase = (day: string) => day.charAt(0).toUpperCase() + day.slice(1);

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Web availability-slot-modal in setup mode (no schedule type / timezone):
 * Day, From, To, the weekly-repeat note and its example, Cancel / Save.
 */
@Component({
  selector: 'gk-availability-slot-modal',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, *, auto" class="bg-white">
      <Label row="0" [text]="context.mode === 'edit' ? 'Edit Availability' : 'Add Availability'" class="text-xl font-bold text-gray-900 px-5 pt-6 pb-3"></Label>

      <ScrollView row="1">
        <StackLayout class="px-5">
          <Label text="Day" class="text-sm font-semibold text-gray-700 mb-2"></Label>
          <FlexboxLayout flexWrap="wrap" [opacity]="context.lockDay ? 0.6 : 1">
            @for (day of days; track day) {
              <Label
                [text]="titleCase(day)"
                class="day-chip"
                [class.day-selected]="day === selectedDay()"
                (tap)="!context.lockDay && selectedDay.set(day)"
              ></Label>
            }
          </FlexboxLayout>

          <GridLayout columns="*, 16, *" rows="auto, auto" class="mt-4">
            <Label row="0" col="0" text="From" class="text-sm font-semibold text-gray-700"></Label>
            <Label row="0" col="2" text="To" class="text-sm font-semibold text-gray-700"></Label>
            <TimePicker row="1" col="0" [hour]="fromHour" [minute]="fromMinute" (timeChange)="from.set(timeOf($event.value))"></TimePicker>
            <TimePicker row="1" col="2" [hour]="toHour" [minute]="toMinute" (timeChange)="to.set(timeOf($event.value))"></TimePicker>
          </GridLayout>

          <GridLayout columns="auto, *" rows="auto" class="note mt-4">
            <gk-icon col="0" name="alert-info" color="#2563EB" [size]="18" verticalAlignment="top"></gk-icon>
            <StackLayout col="1" class="ml-2">
              <Label text="This availability repeats weekly. Each bookable session is 60 min." class="text-sm text-blue-800" textWrap="true"></Label>
              <Label text="Each session is 60 minutes." class="text-xs text-blue-800 mt-2" textWrap="true"></Label>
              <Label text="Example: From 8:00 PM to 11:00 PM" class="text-xs text-blue-800" textWrap="true"></Label>
              <Label text="Time slots created:" class="text-xs font-semibold text-blue-800 mt-1"></Label>
              <Label text="8:00 PM – 9:00 PM, 9:00 PM – 10:00 PM, 10:00 PM – 11:00 PM" class="text-xs text-blue-800" textWrap="true"></Label>
            </StackLayout>
          </GridLayout>
        </StackLayout>
      </ScrollView>

      <GridLayout row="2" columns="*, 12, *" rows="auto" class="px-5 py-4">
        <Button col="0" text="Cancel" class="modal-button modal-cancel" (tap)="close(null)"></Button>
        <Button col="2" text="Save" class="modal-button modal-save" (tap)="save()"></Button>
      </GridLayout>
    </GridLayout>
  `,
  styles: [
    `
      .day-chip {
        border-radius: 999;
        border-width: 1;
        border-color: #d1d5db;
        padding: 8 14;
        margin: 0 8 8 0;
        font-size: 14;
        color: #374151;
      }
      .day-selected {
        border-color: #f97316;
        background-color: #fff7ed;
        color: #c2410c;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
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
        background-color: #e5e7eb;
        color: #374151;
      }
      .modal-save {
        background-color: #f97316;
        color: #ffffff;
      }
    `,
  ],
})
export class AvailabilitySlotModalComponent {
  private readonly params = inject(ModalDialogParams);
  protected readonly context = this.params.context as AvailabilitySlotContext;
  protected readonly days = WEEK_DAYS;
  protected readonly titleCase = titleCase;

  protected readonly selectedDay = signal(this.context.day);
  protected readonly from = signal(this.context.from);
  protected readonly to = signal(this.context.to);

  protected readonly fromHour = Number(this.context.from.split(':')[0]);
  protected readonly fromMinute = Number(this.context.from.split(':')[1]);
  protected readonly toHour = Number(this.context.to.split(':')[0]);
  protected readonly toMinute = Number(this.context.to.split(':')[1]);

  protected timeOf(value: Date): string {
    return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
  }

  protected save(): void {
    this.close({ day: this.selectedDay(), from: this.from(), to: this.to() });
  }

  protected close(result: AvailabilitySlotResult): void {
    this.params.closeCallback(result);
  }
}
