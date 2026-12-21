import { Directive, ElementRef, OnDestroy, inject, signal, viewChild } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { Page, ScrollView } from '@nativescript/core';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { PostLoginService } from '../../core/auth/post-login.service';
import { SessionService } from '../../core/auth/session.service';
import { AvatarValidationError, pickAvatar } from '../../core/files/avatar-image';
import { PickedDocument, cleanupPickedDocument } from '../../core/files/picked-document';
import { ScreenService } from '../../core/layout/screen.service';
import { ProfileService } from '../../core/profile/profile.service';
import { ToastService } from '../../shared/ui/toast.service';
import { ProfileSetupService, SetupError } from './profile-setup.service';

/** What the mentee and mentor setup pages share (web profile-setup building blocks). */
@Directive()
export abstract class SetupPageBase implements OnDestroy {
  protected readonly screen = inject(ScreenService);
  protected readonly toast = inject(ToastService);
  protected readonly setupService = inject(ProfileSetupService);
  protected readonly sessionStore = inject(AuthSessionStore);
  protected readonly session = inject(SessionService);
  protected readonly postLogin = inject(PostLoginService);
  protected readonly profile = inject(ProfileService);

  private readonly scroll = viewChild<ElementRef<ScrollView>>('scroll');

  protected readonly currentStep = signal(1);
  protected readonly isLoading = signal(false);
  protected readonly avatar = signal<PickedDocument | null>(null);
  protected readonly avatarError = signal<string | null>(null);

  /** Web: required, 50–500 characters. */
  protected readonly bio = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(50), Validators.maxLength(500)],
  });
  protected readonly bioLength = signal(0);

  constructor() {
    inject(Page).actionBarHidden = true;
    this.bio.valueChanges.subscribe((value) => this.bioLength.set(value.length));
  }

  ngOnDestroy(): void {
    cleanupPickedDocument(this.avatar());
  }

  protected onLayout(args: { object: { getActualSize(): { width: number; height: number } } }): void {
    const size = args.object.getActualSize();
    this.screen.updateFromSize(size.width, size.height);
  }

  protected async chooseAvatar(): Promise<void> {
    try {
      const picked = await pickAvatar();
      if (!picked) return;
      cleanupPickedDocument(this.avatar());
      this.avatar.set(picked);
      this.avatarError.set(null);
    } catch (error) {
      this.avatarError.set(
        error instanceof AvatarValidationError ? error.message : 'Failed to load image. Please try another file.',
      );
    }
  }

  protected removeAvatar(): void {
    cleanupPickedDocument(this.avatar());
    this.avatar.set(null);
  }

  protected step1Valid(): boolean {
    return this.bio.valid && !!this.avatar();
  }

  protected goTo(step: number): void {
    if (step < 1) return;
    this.currentStep.set(step);
    // Web scrolls to the top between steps.
    this.scroll()?.nativeElement.scrollToVerticalOffset(0, true);
  }

  /** Checks shared by both submits; returns the user id or null after showing why. */
  protected preSubmit(): string | null {
    if (!this.avatar()) {
      this.toast.error('Profile picture is required');
      this.goTo(1);
      return null;
    }
    const userId = this.sessionStore.session()?.user.id;
    if (!userId) {
      this.toast.error('User session not found. Please login again.');
      this.session.signOut();
      return null;
    }
    return userId;
  }

  protected async finish(successMessage: string, flags: { isProfileComplete?: boolean; isMentorProfileComplete?: boolean }) {
    this.postLogin.updateUser(flags);
    this.toast.success(successMessage, 'Welcome!');
    // The header/avatar should show the new photo (web navbar refetches on success).
    void this.profile.load();
    await this.postLogin.continue();
  }

  protected showSubmitError(error: unknown, fallback: string): void {
    const setupError = error as Partial<SetupError>;
    // Session expiry already showed its own toast and went to Login.
    if (setupError?.sessionExpired) return;
    this.toast.error(setupError?.message || fallback, 'Error');
  }
}

/** Trimmed, empties dropped (web submit). */
export const cleanList = (items: string[]) => items.map((item) => item.trim()).filter(Boolean);
