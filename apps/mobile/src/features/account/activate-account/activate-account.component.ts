import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { NativeScriptCommonModule, NativeScriptFormsModule } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import { API_ENDPOINTS, ApiClient, ApiResponse, isApiError } from '../../../core/api/api-client';
import { AuthSessionStore } from '../../../core/auth/auth-session';
import { PostLoginService } from '../../../core/auth/post-login.service';
import { SessionService } from '../../../core/auth/session.service';
import { ScreenService } from '../../../core/layout/screen.service';
import { UserProfile } from '../../../core/profile/profile.service';
import { IconComponent } from '../../../shared/ui/icon.component';

interface ActivationProfile {
  fullName: string;
  email: string;
  role: string;
  avatarUrl: string;
}

interface ActivationRequestStatus {
  status: 'pending' | 'approved' | 'rejected';
  reviewNote?: string | null;
}

/** Mirrors apps/web/src/app/core/profile/pages/account-deactivation-page/account-activation.page. */
@Component({
  selector: 'gk-activate-account',
  imports: [NativeScriptCommonModule, NativeScriptFormsModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './activate-account.component.html',
  styleUrls: ['./activate-account.component.css'],
})
export class ActivateAccountComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly session = inject(SessionService);
  private readonly postLogin = inject(PostLoginService);
  protected readonly screen = inject(ScreenService);

  protected readonly isLoading = signal(true);
  protected readonly isActivating = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly activationRequestSubmitted = signal(false);
  protected readonly activationReason = signal('');
  /** Admin's reason, when the previous request was rejected. */
  protected readonly rejectionNote = signal<string | null>(null);
  protected readonly profile = signal<ActivationProfile | null>(null);

  protected readonly isMentor = computed(() => this.profile()?.role.toLowerCase() === 'mentor');
  protected readonly initials = computed(() => {
    const name = this.profile()?.fullName.trim() ?? '';
    return (
      name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('') || 'GK'
    );
  });

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  protected onLayout(args: { object: { getActualSize(): { width: number; height: number } } }): void {
    const size = args.object.getActualSize();
    this.screen.updateFromSize(size.width, size.height);
  }

  async ngOnInit(): Promise<void> {
    const user = this.sessionStore.session()?.user;
    if (!user) {
      this.signOut();
      return;
    }

    this.profile.set(this.toActivationProfile(user as unknown as Record<string, unknown>));

    try {
      const response = await this.api.get<ApiResponse<UserProfile>>(API_ENDPOINTS.user.profile(user.id), { auth: true });
      if (response.data && typeof response.data === 'object') {
        this.profile.set(this.toActivationProfile(response.data as unknown as Record<string, unknown>));
      }

      // Coming back while a request is still under review should show that,
      // not an empty form inviting them to submit again.
      const request = (
        await this.api.get<ApiResponse<ActivationRequestStatus | null>>(API_ENDPOINTS.user.activationRequest(user.id), {
          auth: true,
        })
      ).data;
      if (request?.status === 'pending') {
        this.activationRequestSubmitted.set(true);
      } else if (request?.status === 'rejected') {
        this.rejectionNote.set(request.reviewNote || 'No reason was given.');
      }
    } catch (error) {
      this.errorMessage.set(messageOf(error, 'Unable to load your account details.'));
    } finally {
      this.isLoading.set(false);
    }
  }

  protected async activateAccount(): Promise<void> {
    const user = this.sessionStore.session()?.user;
    const reason = this.activationReason().trim();

    if (!user || !reason || this.isActivating()) {
      this.errorMessage.set('Please provide a reason before continuing.');
      return;
    }

    this.errorMessage.set(null);
    this.isActivating.set(true);
    try {
      const response = await this.api.patchJson<ApiResponse<{ activationStatus?: 'approved' | 'pending' }>>(
        API_ENDPOINTS.user.activate(user.id),
        { reason },
        { auth: true },
      );
      if (response.data?.activationStatus === 'approved') {
        this.postLogin.updateUser({ status: 'active' });
        await this.postLogin.continue();
      } else {
        this.activationRequestSubmitted.set(true);
      }
    } catch (error) {
      this.errorMessage.set(messageOf(error, 'Unable to process your activation request.'));
    } finally {
      this.isActivating.set(false);
    }
  }

  /** Web ResetAuthState: forget the session without a toast. */
  protected signOut(): void {
    this.session.signOut();
  }

  private toActivationProfile(source: Record<string, unknown>): ActivationProfile {
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    const fullName =
      `${text(source['firstName'])} ${text(source['lastName'])}`.trim() || text(source['fullName']) || 'GuroKonekt member';
    const attachments = source['avatarAttachments'];
    const avatarUrl = Array.isArray(attachments)
      ? text((attachments[0] as Record<string, unknown> | undefined)?.['publicUrl'])
      : '';
    return { fullName, email: text(source['email']), role: text(source['role']) || 'mentee', avatarUrl };
  }
}

function messageOf(error: unknown, fallback: string): string {
  if (isApiError(error) && error.serverMessage?.trim()) return error.serverMessage;
  return fallback;
}
