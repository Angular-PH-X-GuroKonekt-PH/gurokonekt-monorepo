import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { BookingCardInterface, BookingStatus } from '@gurokonekt/models/interfaces/booking/booking.model';
import { BookingService } from '../../core/booking/booking.service';
import { MentorSearchService } from '../../core/mentor/mentor-search.service';
import type { MentorSearchItemInterface } from '@gurokonekt/models/interfaces/search/search.model';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { ScreenService } from '../../core/layout/screen.service';
import { ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { AchievementsComponent } from '../achievements/achievements.component';
import { BookingWidgetComponent, GreetingCardComponent, MentorRecommendedCardComponent } from './dashboard-parts.component';

/** Mirrors apps/web/src/app/features/mentee/pages/mentee-dashboard-page. */
@Component({
  selector: 'gk-mentee-dashboard',
  imports: [
    NativeScriptCommonModule,
    IconComponent,
    GreetingCardComponent,
    BookingWidgetComponent,
    MentorRecommendedCardComponent,
    AchievementsComponent,
  ],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './mentee-dashboard.component.html',
  styleUrls: ['./dashboard.css'],
})
export class MenteeDashboardComponent implements OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly mentorSearch = inject(MentorSearchService);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly router = inject(RouterExtensions);
  protected readonly profile = inject(ProfileService);
  protected readonly screen = inject(ScreenService);

  protected readonly name = computed(() => this.sessionStore.session()?.user.fullName || 'Mentee');

  /** null while loading (web toSignal starts at null). */
  private readonly bookings = signal<BookingCardInterface[] | null>(null);
  protected readonly bookingsLoading = computed(() => this.bookings() === null);

  private readonly upcoming = computed(() =>
    (this.bookings() ?? []).filter((b) => b.status === BookingStatus.PENDING || b.status === BookingStatus.APPROVED),
  );
  protected readonly upcomingCount = computed(() => this.upcoming().length);
  protected readonly upcomingPreview = computed(() =>
    [...this.upcoming()].sort((a, b) => time(a) - time(b)).slice(0, 3),
  );
  protected readonly history = computed(() =>
    (this.bookings() ?? [])
      .filter((b) => b.status === BookingStatus.COMPLETED)
      .sort((a, b) => time(b) - time(a))
      .slice(0, 5),
  );

  protected readonly mentors = signal<MentorSearchItemInterface[] | null>(null);

  ngOnInit(): void {
    void this.profile.ensureLoaded();
    void this.loadBookings();
    void this.loadRecommendations();
  }

  private async loadBookings(): Promise<void> {
    const userId = this.sessionStore.session()?.user.id;
    if (!userId) return;
    // Errors fall back to [] (web handleApiErrorWithFallback): the empty state shows.
    this.bookings.set(await this.bookingService.allForUser(userId));
  }

  private async loadRecommendations(): Promise<void> {
    try {
      this.mentors.set((await this.mentorSearch.recommended(6)).results);
    } catch {
      this.mentors.set([]);
    }
  }

  protected goToTab(tab: 'find-mentors' | 'bookings', queryParams?: Record<string, string>): void {
    this.router.navigate(['/home', tab], { queryParams });
  }

  /** Web: row → /booking-overview?bookingId=, history "View all" → ?tab=Completed. */
  protected openBooking(booking: BookingCardInterface): void {
    this.goToTab('bookings', { bookingId: booking.id });
  }

  protected openMentor(mentor: MentorSearchItemInterface): void {
    this.router.navigate(['/mentor', mentor.id]);
  }
}

const time = (booking: BookingCardInterface) => new Date(booking.sessionDateTime).getTime();
