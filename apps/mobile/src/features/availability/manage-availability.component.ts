import { Component, NO_ERRORS_SCHEMA, OnInit, ViewContainerRef, computed, inject, signal } from '@angular/core';
import { ModalDialogService, NativeScriptCommonModule } from '@nativescript/angular';
import {
  AvailabilityOverrideInterface,
  AvailabilityOverrideType,
  DaysInWeek,
  TimeFrameInterface,
} from '@gurokonekt/models/interfaces/user/user.model';
import { BookingCardInterface, BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import {
  WEEK_DAYS_MONDAY_FIRST,
  activeBookingForFrame,
  bookingSummaryLabel,
  dateKeyForDay,
  formatTimeRange,
  getAvailabilityOverrideForDate,
  isDateRangeFullyExcluded,
  sortFrames,
  timeFrameStatus,
  weekStartKey,
} from '../../core/availability/availability.helpers';
import { validateAvailabilityFrames } from '../../core/availability/availability-validation';
import { AvailabilityResult, AvailabilityService, MentorAvailability, OverridePayload } from '../../core/availability/availability.service';
import { BookingService } from '../../core/booking/booking.service';
import { formatInTimezone } from '../../core/device/date-format';
import { getDeviceTimezone } from '../../core/device/device-timezone';
import { shiftDateKey } from '../../core/device/zoned-time-core';
import { dateKeyInTimezone, localDateTimeToUtc } from '../../core/device/zoned-time';
import { ScreenService } from '../../core/layout/screen.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { ToastService } from '../../shared/ui/toast.service';
import { titleCase } from '../profile-setup/components/availability-slot-modal.component';
import { AvailabilitySheetComponent, AvailabilitySheetContext, AvailabilitySheetResult, ScheduleType } from './availability-sheet.component';
import { DeleteConfirmContext, DeleteConfirmSheetComponent } from './delete-confirm-sheet.component';

type Source = 'recurring' | AvailabilityOverrideType | null;
type Filter = 'all' | 'recurring' | 'date-specific';

interface FrameView {
  frame: TimeFrameInterface;
  /** Index in the sorted list (the order the API uses). */
  index: number;
  booking: BookingCardInterface | null;
  status: 'Available' | 'Pending' | 'Approved';
}

interface DayView {
  day: DaysInWeek;
  dateKey: string;
  dateLabel: string;
  source: Source;
  override: AvailabilityOverrideInterface | null;
  frames: FrameView[];
  available: number;
  bookingsLabel: string;
  hasBookings: boolean;
}

const BADGE: Record<string, { label: string; bg: string; fg: string }> = {
  recurring: { label: 'Recurring', bg: '#EFF6FF', fg: '#1D4ED8' },
  [AvailabilityOverrideType.CustomHours]: { label: 'Custom', bg: '#FFF7ED', fg: '#C2410C' },
  [AvailabilityOverrideType.Temporary]: { label: 'Temporary', bg: '#FFF7ED', fg: '#C2410C' },
  [AvailabilityOverrideType.Unavailable]: { label: 'Unavailable', bg: '#FEF2F2', fg: '#B91C1C' },
};

/** Mirrors the web mentor Manage Availability page (Table View) as day cards. */
@Component({
  selector: 'gk-manage-availability',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './manage-availability.component.html',
  styleUrls: ['./manage-availability.component.css'],
})
export class ManageAvailabilityComponent implements OnInit {
  private readonly availabilityService = inject(AvailabilityService);
  private readonly bookingService = inject(BookingService);
  private readonly modal = inject(ModalDialogService);
  private readonly vcr = inject(ViewContainerRef);
  private readonly toast = inject(ToastService);
  protected readonly screen = inject(ScreenService);

  protected readonly data = signal<MentorAvailability | null>(null);
  private readonly bookings = signal<BookingCardInterface[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly filter = signal<Filter>('all');
  protected readonly expanded = signal<Record<string, boolean>>({});
  protected readonly titleCase = titleCase;
  protected readonly formatTimeRange = formatTimeRange;

  private readonly todayKey = dateKeyInTimezone(new Date(), getDeviceTimezone());
  protected readonly weekStart = signal(weekStartKey(this.todayKey));

  protected readonly timezone = computed(() => this.data()?.availabilityTimezone || getDeviceTimezone());

  protected readonly weekLabel = computed(() => `${this.formatKey(this.weekStart())} - ${this.formatKey(shiftDateKey(this.weekStart(), 6))}`);

  protected readonly days = computed<DayView[]>(() => {
    const data = this.data();
    if (!data) return [];
    const active = this.bookings();
    return WEEK_DAYS_MONDAY_FIRST.map((day) => {
      const dateKey = dateKeyForDay(this.weekStart(), day);
      const override = getAvailabilityOverrideForDate(data.availabilityOverrides, dateKey);
      const recurring = data.availability.find((a) => a.day === day);
      const tz = override?.timezone || data.availabilityTimezone || 'UTC';
      const rawFrames = override ? override.timeFrames ?? [] : recurring?.timeFrames ?? [];
      const frames = sortFrames(rawFrames).map((frame, index) => {
        const booking = activeBookingForFrame(frame, dateKey, active, tz, localDateTimeToUtc);
        return { frame, index, booking, status: timeFrameStatus(booking) };
      });
      const booked = frames.filter((f) => f.booking).map((f) => f.booking!.status);
      const source: Source = override ? override.type : frames.length ? 'recurring' : null;
      return {
        day,
        dateKey,
        dateLabel: this.formatKey(dateKey),
        source,
        override,
        frames,
        available: frames.filter((f) => !f.booking).length,
        bookingsLabel: bookingSummaryLabel(booked),
        hasBookings: booked.length > 0,
      };
    });
  });

  /** Web filter: Recurring = no override with recurring frames; Date-specific = has an override. */
  protected readonly visibleDays = computed(() => {
    const filter = this.filter();
    return this.days().filter((d) =>
      filter === 'all' ? true : filter === 'recurring' ? !d.override && d.source === 'recurring' : !!d.override,
    );
  });

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(!this.data());
    this.loadError.set(null);
    try {
      const [data, pending, approved] = await Promise.all([
        this.availabilityService.get(),
        this.bookingService.listForMentor({ page: 1, limit: 100, status: BookingStatus.PENDING }),
        this.bookingService.listForMentor({ page: 1, limit: 100, status: BookingStatus.APPROVED }),
      ]);
      this.data.set(data);
      this.bookings.set([...pending.items, ...approved.items]);
    } catch (error) {
      this.loadError.set((error as Error)?.message || 'Unable to load your availability.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async onRefresh(args: { object: { refreshing: boolean } }): Promise<void> {
    try {
      await this.load();
    } finally {
      args.object.refreshing = false;
    }
  }

  protected moveWeek(delta: number): void {
    this.weekStart.set(shiftDateKey(this.weekStart(), delta * 7));
  }

  protected thisWeek(): void {
    this.weekStart.set(weekStartKey(this.todayKey));
  }

  protected badge(source: Source) {
    return source ? BADGE[source] : null;
  }

  protected toggle(day: DayView): void {
    if (!day.frames.length) return;
    this.expanded.update((s) => ({ ...s, [day.day]: !s[day.day] }));
  }

  // --- Opening the sheet -------------------------------------------------------

  protected async onAdd(): Promise<void> {
    const result = await this.openSheet({
      title: 'Add Availability',
      scheduleType: 'recurring',
      showScheduleType: true,
      day: DaysInWeek.Monday,
      lockDay: false,
      startDate: this.todayKey,
      endDate: this.todayKey,
      timezone: this.timezone(),
      from: '09:00',
      to: '10:00',
    });
    if (result) await this.save(result, {});
  }

  protected async onEditDay(day: DayView): Promise<void> {
    const first = day.frames[0]?.frame;
    const last = day.frames[day.frames.length - 1]?.frame;
    if (day.override) {
      const result = await this.openSheet({
        title: 'Edit Availability',
        scheduleType: day.override.type,
        showScheduleType: true,
        day: day.day,
        lockDay: true,
        startDate: day.override.startDate,
        endDate: day.override.endDate,
        timezone: day.override.timezone,
        from: first?.from ?? '09:00',
        to: last?.to ?? '10:00',
      });
      if (result) await this.save(result, { override: day.override });
      return;
    }
    const result = await this.openSheet({
      title: 'Edit Availability',
      scheduleType: 'recurring',
      showScheduleType: false,
      day: day.day,
      lockDay: true,
      startDate: this.todayKey,
      endDate: this.todayKey,
      timezone: this.timezone(),
      from: first?.from ?? '09:00',
      to: last?.to ?? '10:00',
    });
    if (result) await this.save(result, { editingDay: day.day });
  }

  protected async onEditFrame(day: DayView, view: FrameView): Promise<void> {
    const override = day.override;
    // Temporary: the pencil edits the whole exception (web).
    if (override?.type === AvailabilityOverrideType.Temporary) {
      await this.onEditDay(day);
      return;
    }
    const result = await this.openSheet({
      title: 'Edit Availability',
      scheduleType: override ? override.type : 'recurring',
      showScheduleType: !!override,
      day: day.day,
      lockDay: true,
      startDate: override?.startDate ?? this.todayKey,
      endDate: override?.endDate ?? this.todayKey,
      timezone: override?.timezone ?? this.timezone(),
      from: view.frame.from,
      to: view.frame.to,
    });
    if (!result) return;
    await this.save(result, override ? { override, overrideFrameIndex: view.index } : { editingDay: day.day, frameIndex: view.index });
  }

  // --- Saving (web saveSlot) ---------------------------------------------------

  private async save(
    form: AvailabilitySheetResult,
    editing: {
      editingDay?: DaysInWeek;
      frameIndex?: number;
      override?: AvailabilityOverrideInterface;
      overrideFrameIndex?: number;
    },
  ): Promise<void> {
    const data = this.data();
    if (!data) return;
    const frame: TimeFrameInterface = { from: form.from, to: form.to };

    if (form.scheduleType !== 'recurring') {
      const endDate = form.scheduleType === AvailabilityOverrideType.CustomHours ? form.startDate : form.endDate;
      if (!form.startDate || !endDate) {
        this.toast.warning('Select a valid date or date range.');
        return;
      }
      const existing = editing.override;
      const sorted = existing ? sortFrames(existing.timeFrames ?? []) : [];
      const timeFrames =
        existing && editing.overrideFrameIndex !== undefined
          ? sorted.map((f, i) => (i === editing.overrideFrameIndex ? frame : f))
          : [frame];
      const payload: OverridePayload = {
        type: form.scheduleType as AvailabilityOverrideType,
        startDate: form.startDate,
        endDate,
        timezone: form.timezone,
        ...(existing?.excludedDates?.length ? { excludedDates: existing.excludedDates } : {}),
        ...(form.scheduleType !== AvailabilityOverrideType.Unavailable ? { timeFrames } : {}),
      };
      const verb = existing ? 'update' : 'add';
      const result = existing
        ? await this.availabilityService.updateOverride(existing.id, payload)
        : await this.availabilityService.addOverride(payload);
      await this.finish(result, `Availability override ${verb === 'update' ? 'updated' : 'added'} successfully.`, `Failed to ${verb} availability override.`);
      return;
    }

    const targetDay = editing.editingDay ?? form.day;
    const existingFrames = sortFrames(data.availability.find((a) => a.day === targetDay)?.timeFrames ?? []);
    const framesToValidate =
      editing.editingDay && editing.frameIndex !== undefined
        ? existingFrames.map((f, i) => (i === editing.frameIndex ? frame : f))
        : editing.editingDay
          ? [frame]
          : [...existingFrames, frame];
    const error = validateAvailabilityFrames(framesToValidate, data.sessionDurationMinutes);
    if (error) {
      this.toast.warning(error);
      return;
    }

    if (editing.editingDay && editing.frameIndex !== undefined) {
      const result = await this.availabilityService.updateFrame(editing.editingDay, editing.frameIndex, frame, form.timezone);
      await this.finish(result, 'Availability updated successfully.', 'Failed to update availability.');
    } else if (editing.editingDay) {
      const updated = data.availability.map((a) => (a.day === editing.editingDay ? { ...a, timeFrames: [frame] } : a));
      const result = await this.availabilityService.replaceAll(updated, form.timezone);
      await this.finish(result, 'Availability updated successfully.', 'Failed to update availability.');
    } else {
      const result = await this.availabilityService.addSlot(form.day, frame, form.timezone);
      await this.finish(result, 'Availability added successfully.', 'Failed to add availability.');
    }
  }

  // --- Deleting ------------------------------------------------------------------

  protected async onDeleteDay(day: DayView): Promise<void> {
    const override = day.override;
    if (!override) {
      if (!(await this.confirm(`Delete ${titleCase(day.day)} availability?`, 'This will remove all available time frames for this day.'))) return;
      const result = await this.availabilityService.deleteSlot(day.day);
      await this.finish(result, 'Availability deleted successfully.', 'Failed to delete availability.');
      return;
    }
    if (override.type === AvailabilityOverrideType.Temporary) {
      if (day.hasBookings) return;
      if (!(await this.confirm(`Make ${day.dateLabel} unavailable?`, 'This will remove this date from your temporary availability.'))) return;
      await this.deleteTemporaryDate(override, day.dateKey);
      return;
    }
    if (!(await this.confirm('Delete this schedule exception?', 'Your recurring schedule will apply to these dates again.'))) return;
    await this.deleteOverride(override.id);
  }

  protected async onDeleteFrame(day: DayView, view: FrameView): Promise<void> {
    const override = day.override;
    const range = formatTimeRange(view.frame);
    if (!override) {
      if (!(await this.confirm(`Delete ${titleCase(day.day)} ${range}?`, 'This will remove only this available time frame.'))) return;
      const result = await this.availabilityService.deleteSlot(day.day, view.index);
      await this.finish(result, 'Availability deleted successfully.', 'Failed to delete availability.');
      return;
    }
    if (override.type === AvailabilityOverrideType.Temporary && view.booking) return;
    if (!(await this.confirm(`Delete ${titleCase(day.day)} ${range}?`, 'This will remove only this available time frame.'))) return;
    await this.deleteOverrideTimeFrame(override, view, day.dateKey);
  }

  private async deleteOverride(id: string): Promise<void> {
    const result = await this.availabilityService.deleteOverride(id);
    await this.finish(result, 'Availability override deleted successfully.', 'Failed to delete availability override.');
  }

  /** Web deleteOverrideTimeFrame. */
  private async deleteOverrideTimeFrame(override: AvailabilityOverrideInterface, view: FrameView, dateKey: string): Promise<void> {
    const sorted = sortFrames(override.timeFrames ?? []);
    const timeFrames = sorted.filter((f, i) =>
      override.type === AvailabilityOverrideType.Temporary ? f.from !== view.frame.from || f.to !== view.frame.to : i !== view.index,
    );

    if (override.type === AvailabilityOverrideType.Temporary && override.startDate !== override.endDate) {
      const result = await this.availabilityService.addOverride({
        type: timeFrames.length ? AvailabilityOverrideType.CustomHours : AvailabilityOverrideType.Unavailable,
        startDate: dateKey,
        endDate: dateKey,
        timezone: override.timezone,
        ...(timeFrames.length ? { timeFrames } : {}),
      });
      await this.finish(result, 'Availability time removed from this date.', 'Failed to remove availability time from this date.');
      return;
    }
    if (!timeFrames.length) {
      await this.deleteOverride(override.id);
      return;
    }
    const result = await this.availabilityService.updateOverride(override.id, {
      type: override.type,
      startDate: override.startDate,
      endDate: override.endDate,
      timezone: override.timezone,
      timeFrames,
    });
    await this.finish(result, 'Availability time frame deleted.', 'Failed to delete availability time frame.');
  }

  /** Web deleteTemporaryDate. */
  private async deleteTemporaryDate(override: AvailabilityOverrideInterface, dateKey: string): Promise<void> {
    if (override.startDate === override.endDate) {
      await this.deleteOverride(override.id);
      return;
    }
    const excludedDates = [...new Set([...(override.excludedDates ?? []), dateKey])];
    if (isDateRangeFullyExcluded(override.startDate, override.endDate, excludedDates)) {
      await this.deleteOverride(override.id);
      return;
    }
    const result = await this.availabilityService.updateOverride(override.id, {
      type: override.type,
      startDate: override.startDate,
      endDate: override.endDate,
      timezone: override.timezone,
      timeFrames: override.timeFrames,
      excludedDates,
    });
    await this.finish(result, `${dateKey} was removed from the schedule.`, 'Failed to remove this date from the schedule.');
  }

  // --- Helpers -------------------------------------------------------------------

  private async finish(result: AvailabilityResult, success: string, failure: string): Promise<void> {
    if (result.ok) {
      this.toast.success(success);
      await this.load();
    } else {
      this.toast.error(result.message || failure);
    }
  }

  private async openSheet(context: Omit<AvailabilitySheetContext, 'sessionMinutes'> & { scheduleType: ScheduleType }) {
    return (await this.modal.showModal(AvailabilitySheetComponent, {
      viewContainerRef: this.vcr,
      context: { ...context, sessionMinutes: this.data()?.sessionDurationMinutes ?? 60 } satisfies AvailabilitySheetContext,
      fullscreen: __ANDROID__,
      animated: true,
      ios: { presentationStyle: UIModalPresentationStyle.FormSheet },
    })) as AvailabilitySheetResult | null | undefined;
  }

  private async confirm(title: string, body: string): Promise<boolean> {
    return !!(await this.modal.showModal(DeleteConfirmSheetComponent, {
      viewContainerRef: this.vcr,
      context: { title, body } satisfies DeleteConfirmContext,
      fullscreen: false,
      animated: true,
      ios: { presentationStyle: UIModalPresentationStyle.FormSheet },
    }));
  }

  /** "Dec 21, 2026" for a date key (calendar date, no timezone shift). */
  private formatKey(key: string): string {
    return formatInTimezone(new Date(`${key}T12:00:00.000Z`), 'MMM d, yyyy', 'UTC');
  }
}
