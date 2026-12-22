import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { NativeScriptCommonModule, NativeScriptFormsModule } from '@nativescript/angular';
import { Page, Utils } from '@nativescript/core';
import type { PasskeySummaryInterface } from '@gurokonekt/models/interfaces/passkey/passkey.model';
import { environment } from '../../environments/environment';
import { passkeysSupported } from '../../core/auth/native-passkey';
import { PasskeyService } from '../../core/auth/passkey.service';
import { SessionService } from '../../core/auth/session.service';
import { formatDate } from '../../core/device/date-format';
import { ScreenService } from '../../core/layout/screen.service';
import { ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { ToastService } from '../../shared/ui/toast.service';
import { SettingsTopBarComponent } from './settings-top-bar.component';
import { isPasskeySynced } from './settings.helpers';

const NAME_MAX = 60;

/**
 * Web passkeys-section: add (created by the device), list, rename and remove.
 * Devices without passkey support can add one on the website instead.
 */
@Component({
  selector: 'gk-passkeys',
  imports: [NativeScriptCommonModule, NativeScriptFormsModule, IconComponent, SettingsTopBarComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './passkeys.component.html',
  styleUrls: ['./settings.css'],
})
export class PasskeysComponent implements OnInit {
  private readonly service = inject(PasskeyService);
  private readonly session = inject(SessionService);
  private readonly profile = inject(ProfileService);
  private readonly toast = inject(ToastService);
  protected readonly screen = inject(ScreenService);

  protected readonly passkeys = signal<PasskeySummaryInterface[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadFailed = signal(false);
  protected readonly reauthMessage = signal<string | null>(null);
  protected readonly renamingId = signal<string | null>(null);
  protected readonly renameValue = signal('');
  protected readonly removingId = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);
  protected readonly nameMax = NAME_MAX;
  protected readonly adding = signal(false);
  protected readonly passkeysSupported = passkeysSupported();

  protected readonly count = computed(() => this.passkeys().length);
  protected readonly isSynced = isPasskeySynced;

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadFailed.set(false);
    try {
      this.passkeys.set(await this.service.list());
    } catch {
      this.loadFailed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected added(passkey: PasskeySummaryInterface): string {
    return `Added ${formatDate(passkey.createdAt, this.profile.timezone())}`;
  }

  protected lastUsed(passkey: PasskeySummaryInterface): string {
    return passkey.lastUsedAt
      ? `Last used ${formatDate(passkey.lastUsedAt, this.profile.timezone())}`
      : 'Not used to sign in yet';
  }

  /** Web passkeys-section add flow, with the device creating the passkey. */
  protected async add(): Promise<void> {
    if (this.adding()) return;
    this.adding.set(true);
    const result = await this.service.register();
    this.adding.set(false);
    switch (result.status) {
      case 'done':
        this.toast.success(result.message, 'Passkey added');
        await this.load();
        break;
      case 'cancelled':
        this.toast.info('No passkey was added.', 'Passkey setup cancelled');
        break;
      case 'unsupported':
        this.toast.error("This device can't create passkeys.", "Couldn't add passkey");
        break;
      case 'failed':
        this.toast.error(result.message, "Couldn't add passkey");
        break;
    }
  }

  protected addOnWeb(): void {
    Utils.openUrl(`${environment.webAppUrl}/settings/passkeys`);
  }

  protected startRename(passkey: PasskeySummaryInterface): void {
    this.removingId.set(null);
    this.renamingId.set(passkey.id);
    this.renameValue.set(passkey.name);
  }

  protected cancelRename(): void {
    this.renamingId.set(null);
  }

  protected async saveRename(passkey: PasskeySummaryInterface): Promise<void> {
    const name = this.renameValue().trim().slice(0, NAME_MAX);
    // Unchanged or blank: nothing to send (web).
    if (!name || name === passkey.name) {
      this.renamingId.set(null);
      return;
    }
    this.busyId.set(passkey.id);
    const result = await this.service.rename(passkey.id, name);
    this.busyId.set(null);
    switch (result.status) {
      case 'done':
        this.passkeys.update((list) => list.map((p) => (p.id === passkey.id ? { ...p, ...result.data } : p)));
        this.renamingId.set(null);
        this.toast.success(result.message, 'Passkey renamed');
        break;
      case 'reauth-required':
        this.reauthMessage.set(result.message);
        break;
      case 'failed':
        this.toast.error(result.message, "Couldn't rename passkey");
        break;
    }
  }

  protected askRemove(passkey: PasskeySummaryInterface): void {
    this.renamingId.set(null);
    this.removingId.set(passkey.id);
  }

  protected async remove(passkey: PasskeySummaryInterface): Promise<void> {
    this.busyId.set(passkey.id);
    const result = await this.service.remove(passkey.id);
    this.busyId.set(null);
    switch (result.status) {
      case 'done':
        this.passkeys.update((list) => list.filter((p) => p.id !== passkey.id));
        this.removingId.set(null);
        this.toast.success(result.message, 'Passkey removed');
        break;
      case 'reauth-required':
        this.removingId.set(null);
        this.reauthMessage.set(result.message);
        break;
      case 'failed':
        this.toast.error(result.message, "Couldn't remove passkey");
        break;
    }
  }

  protected signInAgain(): void {
    this.toast.info('Sign in again, then you can remove the passkey.', 'Confirm it’s you');
    this.session.signOut();
  }
}
