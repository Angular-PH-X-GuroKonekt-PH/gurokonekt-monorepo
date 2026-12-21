import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Application } from '@nativescript/core';
import { NotificationInterface, NotificationStatus } from '@gurokonekt/models/interfaces/notification/notification.model';
import { API_ENDPOINTS, ApiClient, ApiResponse } from '../api/api-client';
import { AuthSessionStore } from '../auth/auth-session';
import { sortNotifications, upsertNotification } from './notification.helpers';

/** While the app is open, check for new notifications this often. */
const REFRESH_INTERVAL_MS = 60_000;

/**
 * The signed-in user's notifications (web NotificationService).
 *
 * The web gets live updates over socket.io; NativeScript has no WebSocket, so
 * the app refreshes on start, when the panel opens, on resume, on pull, after
 * its own booking actions and every minute while in the foreground.
 * Errors are silent like the web: the last good list stays.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly api = inject(ApiClient);
  private readonly sessionStore = inject(AuthSessionStore);

  private readonly state = signal<{ userId: string | null; items: NotificationInterface[]; loaded: boolean }>({
    userId: null,
    items: [],
    loaded: false,
  });
  private timer: ReturnType<typeof setInterval> | null = null;
  private inFlight: Promise<void> | null = null;

  private readonly current = computed(() => {
    const state = this.state();
    return state.userId && state.userId === this.sessionStore.session()?.user.id ? state : null;
  });
  readonly items = computed(() => this.current()?.items ?? []);
  readonly loaded = computed(() => !!this.current()?.loaded);
  readonly unreadCount = computed(() => this.items().filter((n) => n.status === 'UNREAD').length);

  constructor() {
    // Start or stop the refresh loop with the session.
    effect(() => {
      const userId = this.sessionStore.session()?.user.id ?? null;
      if (userId) this.start();
      else this.stop();
    });
    Application.on(Application.resumeEvent, () => {
      if (this.sessionStore.session()) void this.refresh();
    });
  }

  refresh(): Promise<void> {
    this.inFlight ??= this.fetch().finally(() => (this.inFlight = null));
    return this.inFlight;
  }

  async markRead(id: string): Promise<void> {
    try {
      const result = await this.api.patchJson<ApiResponse<NotificationInterface>>(
        API_ENDPOINTS.notifications.read(id),
        {},
        { auth: true },
      );
      if (result.statusCode !== undefined && result.statusCode !== 200) return;
      const existing = this.items().find((n) => n.id === id);
      const updated = result.data ?? (existing ? { ...existing, status: NotificationStatus.READ } : null);
      if (updated) this.setItems(upsertNotification(this.items(), updated));
    } catch {
      // Web: failures are only logged.
    }
  }

  async remove(id: string): Promise<boolean> {
    try {
      const result = await this.api.delete<ApiResponse<null>>(API_ENDPOINTS.notifications.byId(id), { auth: true });
      if (result.statusCode !== undefined && result.statusCode !== 200) return false;
      this.setItems(this.items().filter((n) => n.id !== id));
      return true;
    } catch {
      return false;
    }
  }

  /** Deletes every notification, a few at a time; any that fail stay in the list. */
  async clearAll(): Promise<void> {
    const ids = this.items().map((n) => n.id);
    for (let i = 0; i < ids.length; i += 5) {
      await Promise.all(ids.slice(i, i + 5).map((id) => this.remove(id)));
    }
  }

  private async fetch(): Promise<void> {
    const userId = this.sessionStore.session()?.user.id;
    if (!userId) return;
    try {
      const result = await this.api.get<ApiResponse<NotificationInterface[]>>(API_ENDPOINTS.notifications.me, {
        auth: true,
      });
      if (result.statusCode !== undefined && result.statusCode !== 200) return;
      // Ignore an answer for a user who has since signed out.
      if (this.sessionStore.session()?.user.id !== userId) return;
      this.state.set({ userId, items: sortNotifications(result.data ?? []), loaded: true });
    } catch {
      // Keep the last good list; mark loaded so the panel leaves its skeleton.
      if (this.state().userId === userId) this.state.update((s) => ({ ...s, loaded: true }));
      else this.state.set({ userId, items: [], loaded: true });
    }
  }

  private setItems(items: NotificationInterface[]): void {
    this.state.update((s) => ({ ...s, items }));
  }

  private start(): void {
    if (this.timer) return;
    void this.refresh();
    this.timer = setInterval(() => {
      // Only while the app is in the foreground.
      if (!Application.inBackground) void this.refresh();
    }, REFRESH_INTERVAL_MS);
  }

  private stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.state.set({ userId: null, items: [], loaded: false });
  }
}
