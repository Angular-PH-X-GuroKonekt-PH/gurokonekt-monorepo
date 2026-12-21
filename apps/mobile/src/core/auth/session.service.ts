import { Injectable, NgZone, inject } from '@angular/core';
import { RouterExtensions } from '@nativescript/angular';
import { Http } from '@nativescript/core';
import { environment } from '../../environments/environment';
import { ToastService } from '../../shared/ui/toast.service';
import { SESSION_EXPIRED_MESSAGE } from '../api/api-errors';
import { AuthSessionStore } from './auth-session';
import { isTokenExpired } from './jwt';

const REFRESH_PATH = '/auth/refresh-token';

/**
 * Token lifecycle for signed-in API calls, mirroring the web auth interceptor:
 * refresh shortly before expiry, refresh once on a 401, otherwise end the
 * session. Calls the refresh endpoint with Http directly so ApiClient can
 * depend on this service without a cycle.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly store = inject(AuthSessionStore);
  private readonly router = inject(RouterExtensions);
  private readonly toast = inject(ToastService);
  private readonly zone = inject(NgZone);
  private refreshing: Promise<boolean> | null = null;
  private expiring = false;

  /** A usable access token, refreshed first if it is about to expire. Null when signed out. */
  async accessToken(): Promise<string | null> {
    const session = this.store.session();
    if (!session) return null;
    if (!isTokenExpired(session.accessToken)) return session.accessToken;
    return (await this.refresh()) ? this.store.session()?.accessToken ?? null : null;
  }

  /** Single-flight refresh: concurrent callers share one request. */
  refresh(): Promise<boolean> {
    this.refreshing ??= this.doRefresh().finally(() => (this.refreshing = null));
    return this.refreshing;
  }

  /** The session can't be recovered: same toast and redirect as the web SessionExpired action. */
  expire(): void {
    if (this.expiring || !this.store.session()) return;
    this.expiring = true;
    this.zone.run(() => {
      this.store.clear();
      this.toast.error(SESSION_EXPIRED_MESSAGE, 'Session Expired');
      this.router.navigate(['/login'], { clearHistory: true });
      this.expiring = false;
    });
  }

  /** Web Logout: no API call, just forget the session. */
  signOut(): void {
    this.zone.run(() => {
      this.store.clear();
      this.router.navigate(['/login'], { clearHistory: true });
    });
  }

  /** The API refused a call until required sign-in methods are set up (#463). */
  setupRequired(): void {
    this.zone.run(() => this.router.navigate(['/security-setup'], { clearHistory: true }));
  }

  private async doRefresh(): Promise<boolean> {
    const session = this.store.session();
    if (!session?.refreshToken) return false;
    try {
      const response = await Http.request({
        url: `${environment.apiUrl}${REFRESH_PATH}`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        content: JSON.stringify({ refreshToken: session.refreshToken }),
        timeout: 30000,
      });
      if (response.statusCode >= 400) return false;
      const data = response.content?.toJSON()?.data as { accessToken?: string; refreshToken?: string } | undefined;
      if (!data?.accessToken || !data.refreshToken) return false;
      // The user may have signed out while the request ran.
      const current = this.store.session();
      if (!current) return false;
      this.store.save({ ...current, accessToken: data.accessToken, refreshToken: data.refreshToken });
      return true;
    } catch {
      return false;
    }
  }
}
