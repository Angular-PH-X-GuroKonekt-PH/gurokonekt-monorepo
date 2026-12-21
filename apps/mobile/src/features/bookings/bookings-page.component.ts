import { Component, NO_ERRORS_SCHEMA, OnInit, ViewContainerRef, computed, inject, input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { Dialogs, ScrollEventData, ScrollView } from '@nativescript/core';
import type { BookingCardInterface, BookingSortBy, BookingSortOrder, BookingTab } from '@gurokonekt/models/interfaces/booking/booking.model';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { BookingService } from '../../core/booking/booking.service';
import { ScreenService } from '../../core/layout/screen.service';
import { ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { BookingActionsService } from './booking-actions.service';
import { BookingCardComponent } from './booking-card.component';
import { BookingListStore, PAGE_SIZE } from './booking-list.store';

const TABS: BookingTab[] = ['All', 'Pending', 'Approved', 'Completed', 'Cancelled', 'Rejected'];

/** Copy differs per role (web mentee-booking-overview vs mentor-booking-overview pages). */
const COPY = {
  mentee: {
    title: 'Manage Your Bookings',
    subtitle: 'Stay organized with all your mentorship sessions.',
    cardTitle: 'Booking Overview',
    counterpartySort: { label: 'Mentor', sortBy: 'mentor' as BookingSortBy },
  },
  mentor: {
    title: 'Booking Management',
    subtitle: 'Track your upcoming mentorship sessions and review new requests from mentees',
    cardTitle: 'All Bookings',
    counterpartySort: { label: 'Mentee', sortBy: 'mentee' as BookingSortBy },
  },
};

/**
 * Bookings tab for both roles: the web booking-overview page as a card list
 * with infinite scroll and pull-to-refresh instead of the table pager.
 */
@Component({
  selector: 'gk-bookings-page',
  imports: [NativeScriptCommonModule, IconComponent, BookingCardComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './bookings-page.component.html',
  styleUrls: ['./bookings-page.component.css'],
})
export class BookingsPageComponent implements OnInit {
  readonly viewer = input.required<'mentee' | 'mentor'>();

  private readonly bookings = inject(BookingService);
  private readonly actions = inject(BookingActionsService);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly vcr = inject(ViewContainerRef);
  protected readonly profile = inject(ProfileService);
  protected readonly screen = inject(ScreenService);

  protected readonly tabs = TABS;
  protected readonly skeletons = Array.from({ length: Math.min(5, PAGE_SIZE) }, (_, i) => i);
  protected readonly copy = computed(() => COPY[this.viewer()]);
  protected readonly counterparty = computed(() => (this.viewer() === 'mentee' ? 'mentor' : 'mentee'));

  protected readonly store = new BookingListStore((query) => {
    const userId = this.sessionStore.session()?.user.id;
    if (this.viewer() === 'mentor') return this.bookings.listForMentor(query);
    return userId ? this.bookings.listForUser(userId, query) : Promise.resolve({ items: [], total: 0 });
  });

  ngOnInit(): void {
    void this.profile.ensureLoaded();
    const params = this.route.snapshot.queryParamMap;
    // Web reads ?tab once; only "Completed" is honoured.
    if (params.get('tab') === 'Completed') this.store.tab.set('Completed');
    void this.store.reload();

    this.route.queryParamMap.subscribe((map) => {
      const bookingId = map.get('bookingId');
      if (bookingId) void this.openFromLink(bookingId);
    });
  }

  protected selectTab(tab: BookingTab): void {
    void this.store.setTab(tab);
  }

  protected async chooseSort(): Promise<void> {
    const counterparty = this.copy().counterpartySort;
    const options: Array<{ label: string; sortBy: BookingSortBy; sortOrder: BookingSortOrder }> = [
      { label: 'Date & time (earliest first)', sortBy: 'sessionDateTime', sortOrder: 'asc' },
      { label: 'Date & time (latest first)', sortBy: 'sessionDateTime', sortOrder: 'desc' },
      { label: 'Status (A–Z)', sortBy: 'status', sortOrder: 'asc' },
      { label: 'Status (Z–A)', sortBy: 'status', sortOrder: 'desc' },
      { label: `${counterparty.label} (A–Z)`, sortBy: counterparty.sortBy, sortOrder: 'asc' },
      { label: `${counterparty.label} (Z–A)`, sortBy: counterparty.sortBy, sortOrder: 'desc' },
    ];
    const choice = await Dialogs.action({ message: 'Sort bookings', cancelButtonText: 'Cancel', actions: options.map((o) => o.label) });
    const picked = options.find((o) => o.label === choice);
    if (picked) void this.store.setSort(picked.sortBy, picked.sortOrder);
  }

  protected sortLabel(): string {
    const by = this.store.sortBy();
    const name = by === 'sessionDateTime' ? 'Date & time' : by === 'status' ? 'Status' : this.copy().counterpartySort.label;
    return `${name} ${this.store.sortOrder() === 'asc' ? '↑' : '↓'}`;
  }

  protected async onRefresh(args: { object: { refreshing: boolean } }): Promise<void> {
    const pull = args.object;
    try {
      await this.store.reload();
    } finally {
      pull.refreshing = false;
    }
  }

  /** Infinite scroll: fetch the next page near the bottom. */
  protected onScroll(args: ScrollEventData): void {
    const view = args.object as ScrollView;
    if (view.scrollableHeight - args.scrollY < 300) void this.store.loadMore();
  }

  protected async openDetails(booking: BookingCardInterface): Promise<void> {
    await this.actions.showDetails(this.viewer(), booking, this.vcr);
  }

  protected async openActions(booking: BookingCardInterface): Promise<void> {
    if (await this.actions.openMenu(this.viewer(), booking, this.vcr)) void this.store.reload();
  }

  private async openFromLink(bookingId: string): Promise<void> {
    await this.actions.showDetailsById(this.viewer(), bookingId, this.vcr);
    // Web clears bookingId when the details close.
    void this.router.navigate([], { relativeTo: this.route, queryParams: { bookingId: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
