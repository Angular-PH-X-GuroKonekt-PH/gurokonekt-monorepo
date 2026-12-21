import { Injectable, computed, inject, signal } from '@angular/core';
import { Application, ApplicationSettings } from '@nativescript/core';
import { AuthSessionStore } from '../auth/auth-session';
import { getDeviceTimezone } from '../device/device-timezone';
import { timezonePromptKey, timezonesDiffer } from '../device/timezone-check';
import { zoneOffsetMs } from '../device/zoned-time';
import { ProfileSetupService } from '../../features/profile-setup/profile-setup.service';
import { ProfileService } from './profile.service';

/**
 * Web UserTimezoneService: asks which timezone to show booking times in when
 * the device's differs from the profile's. The device zone is re-read when the
 * app comes back to the foreground, so travelling mid-session is caught too.
 */
@Injectable({ providedIn: 'root' })
export class UserTimezoneService {
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly profile = inject(ProfileService);
  private readonly saver = inject(ProfileSetupService);

  readonly deviceTimezone = signal(getDeviceTimezone());
  /** Bumped on dismiss so shouldPrompt re-reads the stored decision. */
  private readonly decisions = signal(0);

  private readonly user = computed(() => this.sessionStore.session()?.user ?? null);
  readonly profileTimezone = computed(() => this.profile.timezone());

  readonly shouldPrompt = computed(() => {
    this.decisions();
    const user = this.user();
    const role = user?.role?.toLowerCase();
    const profileTimezone = this.profileTimezone();
    if (!user || (role !== 'mentee' && role !== 'mentor') || !profileTimezone) return false;
    if (!timezonesDiffer(profileTimezone, this.deviceTimezone(), zoneOffsetMs)) return false;
    const key = timezonePromptKey(user.id, profileTimezone, this.deviceTimezone());
    return ApplicationSettings.getString(key, '') !== 'dismissed';
  });

  constructor() {
    Application.on(Application.resumeEvent, () => this.deviceTimezone.set(getDeviceTimezone()));
  }

  /** "Keep profile timezone": don't ask again for this pair of zones. */
  dismiss(): void {
    const user = this.user();
    const profileTimezone = this.profileTimezone();
    if (!user || !profileTimezone) return;
    ApplicationSettings.setString(timezonePromptKey(user.id, profileTimezone, this.deviceTimezone()), 'dismissed');
    this.decisions.update((n) => n + 1);
  }

  /** "Use device timezone": saves it as the profile timezone (web does the same). */
  async useDeviceTimezone(): Promise<void> {
    const user = this.user();
    const timezone = this.deviceTimezone();
    if (!user || zoneOffsetMs(timezone, Date.now()) === null) return;
    await this.saver.send(
      user.id,
      [
        ['timezone', timezone],
        ['updatedById', user.id],
      ],
      null,
      'Failed to update profile',
    );
    this.dismiss();
    // Booking times everywhere follow the saved profile timezone.
    await this.profile.load();
  }
}
