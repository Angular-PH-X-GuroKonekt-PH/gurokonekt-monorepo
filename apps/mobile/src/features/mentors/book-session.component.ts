import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import type { MentorBookedSlotInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import type { MentorProfileDetailInterface } from '@gurokonekt/models/interfaces/search/search.model';
import type { AvailabilitySlotInstanceInterface } from '@gurokonekt/models/interfaces/user/user.model';
import { BookingService } from '../../core/booking/booking.service';
import { formatDate, formatTime } from '../../core/device/date-format';
import { shiftDateKey } from '../../core/device/zoned-time-core';
import { dateKeyInTimezone, nativeZoneOps } from '../../core/device/zoned-time';
import { ScreenService } from '../../core/layout/screen.service';
import { MentorSearchService } from '../../core/mentor/mentor-search.service';
import { FALLBACK_AVATAR, ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { MonthCalendarComponent } from '../../shared/ui/month-calendar.component';
import { ToastService } from '../../shared/ui/toast.service';
import { NotificationService } from '../../core/notifications/notification.service';
import { BOOKING_DATE_RANGE_DAYS, bookingSlotKey, buildAvailableBookingDates, formatTimeTo12Hour } from './mentor-time.util';

const NOTES_MAX = 300;

interface SlotOption {
  label: string;
  start: string;
  isBooked: boolean;
}

/** Mirrors apps/web/src/app/features/mentee/pages/mentee-book-session-page. */
@Component({
  selector: 'gk-book-session',
  imports: [NativeScriptCommonModule, IconComponent, MonthCalendarComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './book-session.component.html',
  styleUrls: ['./book-session.component.css'],
})
export class BookSessionComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(RouterExtensions);
  private readonly mentors = inject(MentorSearchService);
  private readonly bookings = inject(BookingService);
  private readonly viewer = inject(ProfileService);
  private readonly toast = inject(ToastService);
  private readonly notifications = inject(NotificationService);
  protected readonly screen = inject(ScreenService);

  protected readonly mentorId = this.route.snapshot.paramMap.get('mentorId') ?? '';
  protected readonly mentor = signal<MentorProfileDetailInterface | null>(null);
  protected readonly loading = signal(true);
  private readonly slots = signal<AvailabilitySlotInstanceInterface[]>([]);
  private readonly booked = signal<MentorBookedSlotInterface[]>([]);

  protected readonly selectedDate = signal<string | null>(null);
  protected readonly selectedSlot = signal<SlotOption | null>(null);
  protected readonly notes = signal('');
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly notesMax = NOTES_MAX;

  protected readonly timezone = computed(() => this.viewer.displayTimezone());
  protected readonly todayKey = computed(() => dateKeyInTimezone(new Date(), this.timezone()));
  protected readonly maxKey = computed(() => shiftDateKey(this.todayKey(), BOOKING_DATE_RANGE_DAYS));

  protected readonly dates = computed(() => buildAvailableBookingDates(this.slots(), this.timezone(), nativeZoneOps));
  protected readonly availableKeys = computed(() => new Set(this.dates().map((d) => d.dateKey)));
  private readonly bookedKeys = computed(() => new Set(this.booked().map((b) => bookingSlotKey(b.sessionDateTime))));

  protected readonly selectedOption = computed(() => this.dates().find((d) => d.dateKey === this.selectedDate()) ?? null);
  protected readonly slotOptions = computed<SlotOption[]>(() =>
    (this.selectedOption()?.timeFrames ?? []).map((frame) => ({
      label: `${formatTimeTo12Hour(frame.from)} - ${formatTimeTo12Hour(frame.to)}`,
      start: frame.start,
      isBooked: this.bookedKeys().has(bookingSlotKey(frame.start)),
    })),
  );

  protected readonly fullName = computed(() => {
    const user = this.mentor()?.user;
    return user ? [user.firstName, user.lastName].filter(Boolean).join(' ') : 'Mentor';
  });
  protected readonly avatar = computed(() => this.mentor()?.user.avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR);

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  async ngOnInit(): Promise<void> {
    await this.viewer.ensureLoaded();
    await this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    const today = this.todayKey();
    const [mentor, booked, slots] = await Promise.all([
      this.mentors.getMentor(this.mentorId),
      this.bookings.bookedSlots(this.mentorId),
      this.bookings.availabilitySlots(this.mentorId, shiftDateKey(today, -1), shiftDateKey(today, BOOKING_DATE_RANGE_DAYS + 1)),
    ]);
    this.mentor.set(mentor);
    this.booked.set(booked);
    this.slots.set(slots);
    this.loading.set(false);
  }

  protected back(): void {
    this.router.back();
  }

  protected selectDate(key: string): void {
    this.selectedDate.set(key);
    this.selectedSlot.set(null);
    this.errorMessage.set(null);
  }

  protected unavailableDate(): void {
    this.errorMessage.set('Please select an available booking date.');
  }

  protected selectSlot(slot: SlotOption): void {
    if (slot.isBooked) {
      this.errorMessage.set('This time slot is already booked.');
      return;
    }
    this.selectedSlot.set(slot);
    this.errorMessage.set(null);
  }

  protected summary(): string {
    const slot = this.selectedSlot();
    if (!slot) return 'No time slot selected yet';
    return `${formatDate(slot.start, this.timezone())} • ${formatTime(slot.start, this.timezone())}`;
  }

  protected async confirm(): Promise<void> {
    const slot = this.selectedSlot();
    if (!this.mentorId || !slot || slot.isBooked) {
      this.errorMessage.set('Please select an available date and time slot.');
      return;
    }
    if (this.submitting()) return;

    this.submitting.set(true);
    const result = await this.bookings.create({
      mentorId: this.mentorId,
      sessionDateTime: new Date(slot.start).toISOString(),
      menteeNotes: this.notes().trim() || undefined,
    });
    this.submitting.set(false);

    if (result.ok) {
      this.toast.success('Your booking request has been submitted and is pending mentor approval.', 'Booking Request Sent');
      void this.notifications.refresh(); // web refreshNotifications()
      // Web goes to /booking-overview; leave the profile/book screens out of history.
      this.router.navigate(['/home', 'bookings'], { clearHistory: true });
    } else {
      this.toast.error(result.message || 'Unable to create booking request. Please try again.', 'Booking Failed');
    }
  }
}
