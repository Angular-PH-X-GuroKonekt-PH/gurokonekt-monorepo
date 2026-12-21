import { Component, NO_ERRORS_SCHEMA, OnInit, ViewContainerRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Page, Utils } from '@nativescript/core';
import { BookingCardInterface, BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { BookingService } from '../../core/booking/booking.service';
import { formatDate, formatTime } from '../../core/device/date-format';
import { ScreenService } from '../../core/layout/screen.service';
import { FALLBACK_AVATAR, ProfileService } from '../../core/profile/profile.service';
import { ReviewService } from '../../core/review/review.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';
import { BookingActionId, BookingActionItem, bookingActionsFor } from './booking-actions';
import { BookingActionsService } from './booking-actions.service';

type ButtonStyle = 'primary' | 'success' | 'info' | 'danger' | 'neutral';

/** Button colours follow the web menu item colours (approve green, reject/cancel red, complete blue). */
const STYLE: Partial<Record<BookingActionId, ButtonStyle>> = {
  approve: 'success',
  update: 'neutral',
  reject: 'danger',
  'mentor-cancel': 'danger',
  complete: 'info',
  'mentee-cancel': 'danger',
  join: 'primary',
  review: 'primary',
};

/**
 * Booking Details as its own screen (replaces the web drawer and the ⋯ menu):
 * schedule, notes, and the actions allowed for this booking as bottom buttons.
 */
@Component({
  selector: 'gk-booking-details',
  imports: [NativeScriptCommonModule, IconComponent, StatusPillComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './booking-details.component.html',
  styleUrls: ['./booking-details.component.css'],
})
export class BookingDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(RouterExtensions);
  private readonly bookings = inject(BookingService);
  private readonly reviews = inject(ReviewService);
  private readonly actions = inject(BookingActionsService);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly profile = inject(ProfileService);
  private readonly vcr = inject(ViewContainerRef);
  protected readonly screen = inject(ScreenService);

  private readonly bookingId = this.route.snapshot.paramMap.get('bookingId') ?? '';
  protected readonly booking = signal<BookingCardInterface | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  private readonly reviewed = signal(false);

  /** Mentor accounts see the mentee and mentor actions; everyone else the mentee view. */
  protected readonly viewer = computed<'mentee' | 'mentor'>(() =>
    this.sessionStore.session()?.user.role?.toLowerCase() === 'mentor' ? 'mentor' : 'mentee',
  );
  protected readonly timezone = computed(() => this.profile.displayTimezone());

  protected readonly person = computed(() => {
    const b = this.booking();
    if (!b) return null;
    return this.viewer() === 'mentee' ? b.mentor : b.mentee;
  });
  protected readonly roleLabel = computed(() => (this.viewer() === 'mentee' ? 'Mentor' : 'Mentee'));
  protected readonly name = computed(() => {
    const p = this.person();
    return p ? `${p.firstName} ${p.lastName}` : this.roleLabel();
  });
  protected readonly avatar = computed(() => this.person()?.avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR);

  /** Each web drawer words empty notes and the footer differently. */
  protected readonly copy = computed(() =>
    this.viewer() === 'mentee'
      ? { noMenteeNotes: 'You did not add notes.', noMentorNotes: 'The mentor has not added notes.' }
      : { noMenteeNotes: 'No notes were provided.', noMentorNotes: 'No mentor notes have been added.' },
  );
  protected readonly bookedLine = computed(() => {
    const b = this.booking();
    if (!b) return '';
    const date = formatDate(b.createdAt, this.timezone());
    const time = formatTime(b.createdAt, this.timezone());
    return this.viewer() === 'mentee' ? `Booked ${date} at ${time}` : `Booked by mentee · ${date}, ${time}`;
  });

  /** Mentor drawer shows "Open session link" for approved bookings (disabled without a link). */
  protected readonly showLink = computed(
    () => this.viewer() === 'mentor' && this.booking()?.status === BookingStatus.APPROVED,
  );

  protected readonly buttons = computed<BookingActionItem[]>(() => {
    const b = this.booking();
    if (!b) return [];
    return bookingActionsFor(this.viewer(), b, { reviewed: this.reviewed() }).filter((a) => a.id !== 'details');
  });

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  ngOnInit(): void {
    void this.profile.ensureLoaded();
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    const booking = await this.bookings.getById(this.bookingId);
    this.booking.set(booking);
    if (booking && this.viewer() === 'mentee' && booking.status === BookingStatus.COMPLETED) {
      this.reviewed.set(await this.reviews.hasReview(booking.id));
    }
    this.loading.set(false);
  }

  protected formatDate = formatDate;
  protected formatTime = formatTime;

  protected styleOf(id: BookingActionId): ButtonStyle {
    return STYLE[id] ?? 'neutral';
  }

  protected back(): void {
    this.router.back();
  }

  protected openLink(): void {
    const link = this.booking()?.sessionLink;
    if (link) Utils.openUrl(link);
  }

  protected async act(action: BookingActionItem): Promise<void> {
    const booking = this.booking();
    if (!booking || this.busy()) return;
    this.busy.set(true);
    try {
      // After a change, go back to the Bookings list (it refreshes via actions.changes).
      if (await this.actions.run(action.id, booking, this.vcr)) {
        this.router.navigate(['/home', 'bookings'], { clearHistory: true });
      }
    } finally {
      this.busy.set(false);
    }
  }
}
