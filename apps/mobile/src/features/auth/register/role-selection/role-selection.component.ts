import { Component, NO_ERRORS_SCHEMA, inject, signal } from '@angular/core';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import { GoogleAuthService, GoogleSignInUnavailableError } from '../../../../core/auth/google-auth.service';
import { AuthApiService } from '../../../../core/auth/auth-api.service';
import { PostLoginService } from '../../../../core/auth/post-login.service';
import { RegistrationRole, RegistrationStore } from '../../../../core/auth/registration.store';
import { ScreenService } from '../../../../core/layout/screen.service';
import { AuthProviderButtonComponent } from '../../../../shared/ui/auth-provider-button.component';
import { ToastService } from '../../../../shared/ui/toast.service';

interface RoleCard {
  role: RegistrationRole;
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  /** Same heroicon as the web card (app-icon), pre-rendered to PNG. */
  icon: string;
}

/** Copy matches apps/web registration-role-selection.page.html word for word. */
const ROLE_CARDS: RoleCard[] = [
  {
    role: 'mentee',
    badge: 'Mentee Path',
    title: 'Learn & Grow',
    description:
      'Get personalized guidance from experienced mentors and accelerate your professional growth.',
    bullets: [
      'Browse and book sessions with available mentors',
      'View mentor availability and schedule meetings',
      'Manage your upcoming mentorship sessions',
    ],
    icon: '~/assets/icons/book-open.png',
  },
  {
    role: 'mentor',
    badge: 'Mentor Path',
    title: 'Lead & Inspire',
    description:
      'Share your expertise, build meaningful relationships, and make a lasting impact on the next generation of professionals.',
    bullets: [
      'Set your availability and accept booking requests',
      'Manage your mentorship session calendar',
      'Connect with mentees through scheduled sessions',
    ],
    icon: '~/assets/icons/user-group.png',
  },
];

@Component({
  selector: 'gk-role-selection',
  imports: [NativeScriptCommonModule, AuthProviderButtonComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './role-selection.component.html',
  styleUrls: ['./role-selection.component.css'],
})
export class RoleSelectionComponent {
  private readonly router = inject(RouterExtensions);
  private readonly googleAuth = inject(GoogleAuthService);
  private readonly authApi = inject(AuthApiService);
  private readonly toast = inject(ToastService);
  private readonly postLogin = inject(PostLoginService);
  protected readonly store = inject(RegistrationStore);
  protected readonly screen = inject(ScreenService);

  protected readonly cards = ROLE_CARDS;
  protected readonly selectedRole = signal<RegistrationRole | null>(this.store.selectedRole());
  protected readonly isGoogleLoading = signal(false);

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  protected onLayout(args: { object: { getActualSize(): { width: number; height: number } } }): void {
    const size = args.object.getActualSize();
    this.screen.updateFromSize(size.width, size.height);
  }

  protected selectRole(role: RegistrationRole): void {
    this.selectedRole.set(role);
  }

  protected continue(): void {
    const role = this.selectedRole();
    if (!role) return;
    this.store.selectedRole.set(role);
    this.router.navigate(['/register', role], { transition: { name: 'slide' } });
  }

  protected useDifferentMethod(): void {
    this.store.clearGoogleRegistration();
  }

  protected async signUpWithGoogle(): Promise<void> {
    if (this.isGoogleLoading()) return;
    this.isGoogleLoading.set(true);
    try {
      const idToken = await this.googleAuth.getIdToken();
      if (!idToken) return; // cancelled

      const result = await this.authApi.signInWithGoogle(idToken);
      if (result.kind === 'signed-in') {
        // The account already exists: sign in, same as the web continueAfterGoogle.
        await this.postLogin.signedIn(result.session);
        return;
      }

      this.store.startGoogleRegistration(result.context);
      this.toast.info(
        'Choose your role and fill in a few details to finish creating your account.',
        'Almost there!',
      );
    } catch (error: any) {
      if (error instanceof GoogleSignInUnavailableError) {
        this.toast.warning(error.message, 'Google sign-up unavailable');
      } else {
        this.toast.error(error?.message || 'Google sign-in failed. Please try again.', 'Google Sign-In Error');
      }
    } finally {
      this.isGoogleLoading.set(false);
    }
  }
}
