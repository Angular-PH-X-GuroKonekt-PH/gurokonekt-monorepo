import { signal } from '@angular/core';
import type {
  BookingCardInterface,
  BookingSortBy,
  BookingSortOrder,
  BookingStatus,
  BookingTab,
} from '@gurokonekt/models/interfaces/booking/booking.model';

export const PAGE_SIZE = 10;

export interface ListQuery {
  page: number;
  limit: number;
  status?: BookingStatus;
  sortBy: BookingSortBy;
  sortOrder: BookingSortOrder;
}

export type FetchPage = (query: ListQuery) => Promise<{ items: BookingCardInterface[]; total: number }>;

/**
 * Bookings list state for infinite scroll, replacing the web table's pager.
 * Same server params as web (tab → status, sortBy/sortOrder, page/limit);
 * a request counter drops stale responses like the web's switchMap.
 */
export class BookingListStore {
  readonly tab = signal<BookingTab>('All');
  readonly sortBy = signal<BookingSortBy>('sessionDateTime');
  readonly sortOrder = signal<BookingSortOrder>('asc');
  readonly items = signal<BookingCardInterface[]>([]);
  readonly total = signal(0);
  /** First load only (web shows the skeleton until the first response). */
  readonly loading = signal(true);
  readonly refreshing = signal(false);
  readonly loadingMore = signal(false);

  private page = 1;
  private requestId = 0;

  constructor(private readonly fetchPage: FetchPage) {}

  hasMore(): boolean {
    return this.items().length < this.total();
  }

  setTab(tab: BookingTab): Promise<void> {
    if (tab === this.tab()) return Promise.resolve();
    this.tab.set(tab);
    return this.reload();
  }

  setSort(sortBy: BookingSortBy, sortOrder: BookingSortOrder): Promise<void> {
    this.sortBy.set(sortBy);
    this.sortOrder.set(sortOrder);
    return this.reload();
  }

  /** Back to page 1 (tab/sort change, pull-to-refresh, after an action). */
  async reload(): Promise<void> {
    const id = ++this.requestId;
    this.page = 1;
    this.loadingMore.set(false);
    const result = await this.fetchPage(this.query(1));
    if (id !== this.requestId) return;
    this.items.set(result.items);
    this.total.set(result.total);
    this.loading.set(false);
  }

  async refresh(): Promise<void> {
    this.refreshing.set(true);
    try {
      await this.reload();
    } finally {
      this.refreshing.set(false);
    }
  }

  async loadMore(): Promise<void> {
    if (this.loading() || this.loadingMore() || !this.hasMore()) return;
    const id = this.requestId;
    this.loadingMore.set(true);
    const next = this.page + 1;
    try {
      const result = await this.fetchPage(this.query(next));
      if (id !== this.requestId) return;
      this.page = next;
      const seen = new Set(this.items().map((b) => b.id));
      this.items.set([...this.items(), ...result.items.filter((b) => !seen.has(b.id))]);
      this.total.set(result.total);
    } finally {
      if (id === this.requestId) this.loadingMore.set(false);
    }
  }

  /** Swap in a booking returned by an action without reloading. */
  replace(booking: BookingCardInterface): void {
    this.items.set(this.items().map((b) => (b.id === booking.id ? { ...b, ...booking } : b)));
  }

  private query(page: number): ListQuery {
    const tab = this.tab();
    return {
      page,
      limit: PAGE_SIZE,
      status: tab === 'All' ? undefined : (tab.toUpperCase() as BookingStatus),
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };
  }
}
