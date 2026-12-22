import { Component, NO_ERRORS_SCHEMA, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NativeScriptCommonModule, NativeScriptFormsModule, RouterExtensions } from '@nativescript/angular';
import { Page, Utils } from '@nativescript/core';
import { environment } from '../../../environments/environment';
import { AuthApiService } from '../../../core/auth/auth-api.service';
import { PasskeyService } from '../../../core/auth/passkey.service';
import { PostLoginService } from '../../../core/auth/post-login.service';
import { GoogleAuthService, GoogleSignInUnavailableError } from '../../../core/auth/google-auth.service';
import { RegistrationStore } from '../../../core/auth/registration.store';
import { ScreenService } from '../../../core/layout/screen.service';
import { AuthProviderButtonComponent } from '../../../shared/ui/auth-provider-button.component';
import { TextFieldComponent } from '../../../shared/ui/text-field.component';
import { ToastService } from '../../../shared/ui/toast.service';

type SignInMethod = 'password' | 'google' | 'passkey';

/** Mirrors apps/web/src/app/core/auth/pages/login-page (copy, order and styling). */
@Component({
  selector: 'gk-login',
  imports: [NativeScriptCommonModule, NativeScriptFormsModule, ReactiveFormsModule, TextFieldComponent, AuthProviderButtonComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(RouterExtensions);
  private readonly authApi = inject(AuthApiService);
  private readonly googleAuth = inject(GoogleAuthService);
  private readonly passkeys = inject(PasskeyService);
  private readonly postLogin = inject(PostLoginService);
  private readonly registrationStore = inject(RegistrationStore);
  private readonly toast = inject(ToastService);
  protected readonly screen = inject(ScreenService);

  protected readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(1)]],
  });
  protected readonly controls = this.loginForm.controls;

  /** The sign-in currently running. Only one may run at a time. */
  protected readonly activeMethod = signal<SignInMethod | null>(null);
  /** The latest sign-in error, kept on the screen as well as in a toast. */
  protected readonly inlineError = signal<string | null>(null);
  protected readonly isBusy = computed(() => this.activeMethod() !== null);

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  protected onLayout(args: { object: { getActualSize(): { width: number; height: number } } }): void {
    const size = args.object.getActualSize();
    this.screen.updateFromSize(size.width, size.height);
  }

  protected async onSubmit(): Promise<void> {
    if (this.isBusy()) return;
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.startAttempt('password');
    try {
      const { email, password } = this.loginForm.getRawValue();
      const session = await this.authApi.login({ email: email.trim(), password });
      await this.postLogin.signedIn(session);
    } catch (error: any) {
      this.showError(error?.message || 'An unexpected error occurred. Please try again.');
    } finally {
      this.activeMethod.set(null);
    }
  }

  protected async signInWithGoogle(): Promise<void> {
    if (this.isBusy()) return;

    this.startAttempt('google');
    try {
      const idToken = await this.googleAuth.getIdToken();
      if (!idToken) return; // cancelled

      const result = await this.authApi.signInWithGoogle(idToken);
      if (result.kind === 'signed-in') {
        await this.postLogin.signedIn(result.session);
        return;
      }

      // New Google account: finish registering (same as web continueAfterGoogle).
      this.registrationStore.startGoogleRegistration(result.context);
      this.toast.info(
        'Choose your role and fill in a few details to finish creating your account.',
        'Almost there!',
      );
      this.router.navigate(['/register'], { transition: { name: 'slide' } });
    } catch (error: any) {
      if (error instanceof GoogleSignInUnavailableError) {
        this.toast.warning(error.message, 'Google sign-in unavailable');
      } else {
        this.showError(error?.message || 'Google sign-in failed. Please try again.');
      }
    } finally {
      this.activeMethod.set(null);
    }
  }

  /** Web passkey-sign-in-button: the device offers its GuroKonekt passkeys. */
  protected async signInWithPasskey(): Promise<void> {
    if (this.isBusy()) return;

    this.startAttempt('passkey');
    try {
      const result = await this.passkeys.signIn();
      switch (result.status) {
        case 'done':
          await this.postLogin.signedIn(result.data);
          break;
        case 'cancelled':
          this.toast.info('You can try again or sign in another way.', 'Passkey sign-in cancelled');
          break;
        case 'unsupported':
          this.showError("Passkey sign-in isn't supported on this browser or device.");
          break;
        case 'failed':
          this.showError(result.message);
          break;
      }
    } finally {
      this.activeMethod.set(null);
    }
  }

  protected navigateToRegister(): void {
    this.router.navigate(['/register'], { transition: { name: 'slide' } });
  }

  protected navigateToForgotPassword(): void {
    // Resets finish on the website: the API builds the emailed link from the request's
    // Origin, which the app doesn't send, so the request is made there too.
    Utils.openUrl(`${environment.webAppUrl}/forgot-password`);
  }

  private startAttempt(method: SignInMethod): void {
    this.inlineError.set(null);
    this.activeMethod.set(method);
  }

  private showError(message: string): void {
    this.inlineError.set(message);
    this.toast.error(message, 'Login Failed');
  }
}
