import { Component, NO_ERRORS_SCHEMA, OnInit, inject, signal } from '@angular/core';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import type { SignInMethodsInterface } from '@gurokonekt/models/interfaces/sign-in-methods/sign-in-methods.model';
import { GoogleAuthService, GoogleSignInUnavailableError } from '../../core/auth/google-auth.service';
import { SessionService } from '../../core/auth/session.service';
import { SignInMethodsService } from '../../core/auth/sign-in-methods.service';
import { ScreenService } from '../../core/layout/screen.service';
import { AuthProviderButtonComponent } from '../../shared/ui/auth-provider-button.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { ToastService } from '../../shared/ui/toast.service';
import { SettingsTopBarComponent } from './settings-top-bar.component';

/** Web sign-in-methods-section: password, Google and passkeys for this account. */
@Component({
  selector: 'gk-sign-in-methods',
  imports: [NativeScriptCommonModule, IconComponent, AuthProviderButtonComponent, SettingsTopBarComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './sign-in-methods.component.html',
  styleUrls: ['./settings.css'],
})
export class SignInMethodsComponent implements OnInit {
  private readonly service = inject(SignInMethodsService);
  private readonly googleAuth = inject(GoogleAuthService);
  private readonly session = inject(SessionService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(RouterExtensions);
  protected readonly screen = inject(ScreenService);

  protected readonly methods = signal<SignInMethodsInterface | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadFailed = signal(false);
  protected readonly busy = signal<'connect' | 'disconnect' | null>(null);
  protected readonly confirmingDisconnect = signal(false);
  protected readonly reauthMessage = signal<string | null>(null);
  protected readonly googleAvailable = this.googleAuth.isAvailable;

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
      this.methods.set(await this.service.list());
    } catch {
      this.loadFailed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected passkeyText(count: number): string {
    if (!count) return 'None yet. Sign in with your fingerprint, face or screen lock.';
    return `${count} ${count === 1 ? 'passkey' : 'passkeys'} set up.`;
  }

  protected openPasskeys(): void {
    this.router.navigate(['/settings', 'passkeys']);
  }

  protected async connectGoogle(): Promise<void> {
    if (this.busy()) return;
    this.busy.set('connect');
    try {
      const idToken = await this.googleAuth.getIdToken();
      if (!idToken) return; // cancelled
      const result = await this.service.connectGoogle(idToken);
      switch (result.status) {
        case 'done':
          this.reauthMessage.set(null);
          this.toast.success(result.message, 'Google connected');
          if (result.data) this.methods.set(result.data);
          else await this.load();
          break;
        case 'reauth-required':
          this.reauthMessage.set(result.message);
          break;
        case 'failed':
          this.toast.error(result.message, "Couldn't connect Google");
          break;
      }
    } catch (error: any) {
      if (error instanceof GoogleSignInUnavailableError) {
        this.toast.warning(error.message, 'Google unavailable');
      } else {
        this.toast.error(error?.message || 'Something went wrong. Please try again.', "Couldn't connect Google");
      }
    } finally {
      this.busy.set(null);
    }
  }

  protected async disconnectGoogle(): Promise<void> {
    if (this.busy()) return;
    this.busy.set('disconnect');
    const result = await this.service.disconnectGoogle();
    this.busy.set(null);
    switch (result.status) {
      case 'done':
        this.confirmingDisconnect.set(false);
        this.reauthMessage.set(null);
        this.toast.success(result.message, 'Google disconnected');
        if (result.data) this.methods.set(result.data);
        else await this.load();
        break;
      case 'reauth-required':
        this.confirmingDisconnect.set(false);
        this.reauthMessage.set(result.message);
        break;
      case 'failed':
        this.toast.error(result.message, "Couldn't disconnect Google");
        break;
    }
  }

  /** Web: sign out so the next sign-in is fresh enough for the change. */
  protected signInAgain(): void {
    this.toast.info('Sign in again, then you can change how you sign in.', 'Confirm it’s you');
    this.session.signOut();
  }
}
