import { Component, NO_ERRORS_SCHEMA, OnInit, ViewContainerRef, computed, inject, signal } from '@angular/core';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Utils } from '@nativescript/core';
import { BookingCardInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import type { MentorDashboardInterface } from '@gurokonekt/models/interfaces/user/mentor-dashboard.model';
import { API_ENDPOINTS, ApiClient, ApiResponse } from '../../core/api/api-client';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { formatDate, formatTime } from '../../core/device/date-format';
import { ScreenService } from '../../core/layout/screen.service';
import { FALLBACK_AVATAR, ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { AchievementsComponent } from '../achievements/achievements.component';
import { BookingService } from '../../core/booking/booking.service';
import { BookingActionsService } from '../bookings/booking-actions.service';
import { StatusPillComponent } from '../../shared/ui/status-pill.component';

type BookingTab = 'All' | 'Pending' | 'Approved' | 'Completed';

/** Mirrors apps/web/src/app/features/mentor/pages/mentor-dashboard-page. */
@Component({
  selector: 'gk-mentor-dashboard',
  imports: [NativeScriptCommonModule, IconComponent, AchievementsComponent, StatusPillComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './mentor-dashboard.component.html',
  styleUrls: ['./dashboard.css', './mentor-dashboard.component.css'],
})
export class MentorDashboardComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly router = inject(RouterExtensions);
  private readonly bookingService = inject(BookingService);
  private readonly actions = inject(BookingActionsService);
  private readonly viewContainerRef = inject(ViewContainerRef);
  protected readonly profile = inject(ProfileService);
  protected readonly screen = inject(ScreenService);

  // The web falls back to 'Mentee' here, which reads as a typo on a mentor screen.
  protected readonly name = computed(() => this.sessionStore.session()?.user.fullName || 'Mentor');

  protected readonly dashboardState = signal<'loading' | 'loaded' | 'error'>('loading');
  protected readonly dashboard = signal<MentorDashboardInterface | null>(null);
  protected readonly nextSession = computed(() => this.dashboard()?.nextUpcomingSession ?? null);

  protected readonly tabs: BookingTab[] = ['All', 'Pending', 'Approved', 'Completed'];
  protected readonly activeTab = signal<BookingTab>('All');
  protected readonly bookings = signal<BookingCardInterface[] | null>(null);
  protected readonly visibleBookings = computed(() => {
    const tab = this.activeTab();
    const all = this.bookings() ?? [];
    const filtered = tab === 'All' ? all : all.filter((b) => b.status === tab.toUpperCase());
    return filtered.slice(0, 4);
  });

  protected readonly fallbackAvatar = FALLBACK_AVATAR;

  ngOnInit(): void {
    void this.profile.ensureLoaded();
    void this.loadDashboard();
    void this.loadBookings();
  }

  private async loadDashboard(): Promise<void> {
    const userId = this.sessionStore.session()?.user.id;
    if (!userId) return;
    this.dashboardState.set('loading');
    try {
      const result = await this.api.get<ApiResponse<MentorDashboardInterface>>(API_ENDPOINTS.user.dashboard(userId), { auth: true });
      this.dashboard.set(result.data);
      this.dashboardState.set('loaded');
    } catch {
      this.dashboardState.set('error');
    }
  }

  private async loadBookings(): Promise<void> {
    const page = await this.bookingService.listForMentor({ page: 1, limit: 10, sortBy: 'sessionDateTime', sortOrder: 'asc' });
    this.bookings.set(page.items);
  }

  protected stat(key: 'pendingBookingRequestsCount' | 'upcomingSessions' | 'totalCompletedSessions'): string {
    if (this.dashboardState() === 'error') return '—';
    return String(this.dashboard()?.quickStats?.[key] ?? 0);
  }

  protected nextSessionWhen(): string {
    const session = this.nextSession();
    if (!session) return '';
    const tz = this.profile.timezone();
    return `with ${session.menteeName} • ${formatDate(session.sessionDateTime, tz)} at ${formatTime(session.sessionDateTime, tz)}`;
  }

  protected joinCall(): void {
    const link = this.nextSession()?.sessionLink;
    if (link) Utils.openUrl(link);
  }

  protected menteeName(booking: BookingCardInterface): string {
    return booking.mentee ? `${booking.mentee.firstName} ${booking.mentee.lastName}` : 'Mentee';
  }

  protected menteeAvatar(booking: BookingCardInterface): string {
    return booking.mentee?.avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR;
  }

  protected when(booking: BookingCardInterface): string {
    const tz = this.profile.timezone();
    return `${formatDate(booking.sessionDateTime, tz)}, ${formatTime(booking.sessionDateTime, tz)}`;
  }

  protected async openDetails(booking: BookingCardInterface): Promise<void> {
    await this.actions.showDetails('mentor', booking, this.viewContainerRef);
  }

  /** Same ⋯ actions as the web dashboard table; refresh stats and rows after a change. */
  protected async openActions(booking: BookingCardInterface): Promise<void> {
    if (await this.actions.openMenu('mentor', booking, this.viewContainerRef)) {
      void this.loadDashboard();
      void this.loadBookings();
    }
  }

  protected viewAllBookings(): void {
    this.router.navigate(['/home', 'bookings']);
  }
}
