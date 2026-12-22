import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NativeScriptCommonModule, NativeScriptFormsModule, RouterExtensions } from '@nativescript/angular';
import { Page, Utils } from '@nativescript/core';
import { environment } from '../../environments/environment';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { GoogleAuthService, GoogleSignInUnavailableError } from '../../core/auth/google-auth.service';
import { passkeysSupported } from '../../core/auth/native-passkey';
import { PasskeyService } from '../../core/auth/passkey.service';
import { PostLoginService } from '../../core/auth/post-login.service';
import { ScreenService } from '../../core/layout/screen.service';
import { SecuritySetupService } from '../../core/security-setup/security-setup.service';
import { AuthProviderButtonComponent } from '../../shared/ui/auth-provider-button.component';
import { TextFieldComponent } from '../../shared/ui/text-field.component';
import { ToastService } from '../../shared/ui/toast.service';

type Step = 'password' | 'google' | 'passkey';

/**
 * Where signed-in users land while their account is missing a sign-in method the
 * platform requires (#463). Mirrors apps/web/src/app/core/security-setup. It can't be
 * skipped: the API answers every other request with 403 until the list is complete.
 */
@Component({
  selector: 'gk-security-setup',
  imports: [
    NativeScriptCommonModule,
    NativeScriptFormsModule,
    ReactiveFormsModule,
    TextFieldComponent,
    AuthProviderButtonComponent,
  ],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './security-setup.component.html',
  styleUrls: ['./security-setup.component.css'],
})
export class SecuritySetupComponent implements OnInit {
  private readonly setup = inject(SecuritySetupService);
  private readonly googleAuth = inject(GoogleAuthService);
  private readonly passkeys = inject(PasskeyService);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly postLogin = inject(PostLoginService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(RouterExtensions);
  protected readonly screen = inject(ScreenService);

  protected readonly status = this.setup.status;
  protected readonly isLoading = signal(true);
  protected readonly loadFailed = signal(false);
  protected readonly busy = signal<Step | null>(null);
  protected readonly reauthMessage = signal<string | null>(null);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly newPassword = new FormControl('', { nonNullable: true });
  protected readonly confirmPassword = new FormControl('', { nonNullable: true });
  protected readonly completed = computed(() => !!this.status()?.requirementsCompleted);

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  ngOnInit(): void {
    void this.load();
  }

  protected onLayout(args: { object: { getActualSize(): { width: number; height: number } } }): void {
    const size = args.object.getActualSize();
    this.screen.updateFromSize(size.width, size.height);
  }

  protected async load(): Promise<void> {
    this.isLoading.set(true);
    this.loadFailed.set(false);
    try {
      await this.setup.refresh();
    } catch {
      this.loadFailed.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  protected async setPassword(): Promise<void> {
    if (this.busy()) return;
    // Strength rules are checked by the API, which returns the message to show.
    const password = this.newPassword.value;
    if (password !== this.confirmPassword.value) {
      this.passwordError.set('Passwords do not match.');
      return;
    }

    this.passwordError.set(null);
    this.busy.set('password');
    const result = await this.setup.setPassword(password, this.confirmPassword.value);
    this.busy.set(null);
    switch (result.status) {
      case 'done':
        this.newPassword.reset();
        this.confirmPassword.reset();
        this.toast.success(result.message, 'Password set');
        break;
      case 'reauth-required':
        this.reauthMessage.set(result.message);
        break;
      case 'failed':
        this.passwordError.set(result.message);
        break;
    }
  }

  /** For devices that can't create passkeys (Android 8 and older, iOS 15 and older). */
  protected readonly passkeysSupported = passkeysSupported();

  /** Web security-setup passkey step: success reloads the status; cancel is silent. */
  protected async registerPasskey(): Promise<void> {
    if (this.busy()) return;
    this.busy.set('passkey');
    const result = await this.passkeys.register();
    this.busy.set(null);
    switch (result.status) {
      case 'done':
        this.toast.success(result.message, 'Passkey added');
        await this.load();
        break;
      case 'unsupported':
        this.toast.error("This device can't create passkeys.", "Couldn't add passkey");
        break;
      case 'failed':
        this.toast.error(result.message, "Couldn't add passkey");
        break;
    }
  }

  protected openWebSetup(): void {
    Utils.openUrl(`${environment.webAppUrl}/security-setup`);
  }

  protected async connectGoogle(): Promise<void> {
    if (this.busy()) return;
    this.busy.set('google');
    try {
      const idToken = await this.googleAuth.getIdToken();
      if (!idToken) return; // cancelled

      const result = await this.setup.connectGoogle(idToken);
      switch (result.status) {
        case 'done':
          this.reauthMessage.set(null);
          this.toast.success(result.message, 'Google connected');
          await this.load();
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

  protected async continue(): Promise<void> {
    if (this.completed()) await this.postLogin.continue();
  }

  /** After signing in again, the user is brought straight back here. */
  protected signOut(): void {
    this.sessionStore.clear();
    this.setup.status.set(null);
    this.router.navigate(['/login'], { clearHistory: true });
  }
}
