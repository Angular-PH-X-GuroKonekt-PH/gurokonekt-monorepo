import { Component, NO_ERRORS_SCHEMA, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { NativeScriptCommonModule, NativeScriptFormsModule, RouterExtensions } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import { COUNTRIES, EXPERTISE_OPTIONS, REGISTRATION_LANGUAGES } from '@gurokonekt/utils';
import {
  DaysInWeek,
  MenteePreferredSessionType,
  TimeFrameInterface,
} from '@gurokonekt/models/interfaces/user/user.model';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { PostLoginService } from '../../core/auth/post-login.service';
import { SessionService } from '../../core/auth/session.service';
import { formatTimeRange, sortFrames } from '../../core/availability/availability.helpers';
import { getTimezoneOptions } from '../../core/device/device-timezone';
import { AvatarValidationError, pickAvatar } from '../../core/files/avatar-image';
import { PickedDocument, cleanupPickedDocument } from '../../core/files/picked-document';
import { ScreenService } from '../../core/layout/screen.service';
import { ProfileService, UserProfile, resolveAvatarUrl } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { SelectFieldComponent } from '../../shared/ui/select-field.component';
import { SelectOption } from '../../shared/ui/select-modal.component';
import { TextFieldComponent } from '../../shared/ui/text-field.component';
import { ToastService } from '../../shared/ui/toast.service';
import {
  SetupAvatarComponent,
  SetupBioComponent,
  SetupSessionTypesComponent,
  SetupTextListComponent,
} from '../profile-setup/components/setup-fields.component';
import { isTextListValid } from '../profile-setup/components/text-list.validation';
import { INTEREST_OPTIONS } from '../profile-setup/interest.constants';
import { ProfileSetupService, SetupError } from '../profile-setup/profile-setup.service';
import { SettingsTopBarComponent } from './settings-top-bar.component';
import { LINKEDIN_PATTERN, PHONE_PATTERN, menteeEditFields, mentorEditFields } from './settings.helpers';

const DAYS = Object.values(DaysInWeek);

/** Web: years of experience 1–60, one message for both bounds. */
function yearsRange(control: AbstractControl): ValidationErrors | null {
  const raw = `${control.value ?? ''}`.trim();
  if (!raw) return null;
  const years = Number(raw);
  return Number.isInteger(years) && years >= 1 && years <= 60 ? null : { yearsRange: true };
}

/** Web profile-edit-section: personal info, role details and picture. */
@Component({
  selector: 'gk-edit-profile',
  imports: [
    NativeScriptCommonModule,
    NativeScriptFormsModule,
    ReactiveFormsModule,
    IconComponent,
    SettingsTopBarComponent,
    TextFieldComponent,
    SelectFieldComponent,
    SetupAvatarComponent,
    SetupBioComponent,
    SetupSessionTypesComponent,
    SetupTextListComponent,
  ],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './edit-profile.component.html',
  styleUrls: ['./settings.css', './edit-profile.component.css'],
})
export class EditProfileComponent implements OnInit, OnDestroy {
  private readonly profile = inject(ProfileService);
  private readonly saver = inject(ProfileSetupService);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly session = inject(SessionService);
  private readonly postLogin = inject(PostLoginService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(RouterExtensions);
  protected readonly screen = inject(ScreenService);

  protected readonly isMentor = computed(() => this.sessionStore.session()?.user.role?.toLowerCase() === 'mentor');
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);

  // Picture: a new pick, else the saved photo (removing only clears it on screen, as on the web).
  protected readonly newAvatar = signal<PickedDocument | null>(null);
  protected readonly currentAvatar = signal<string | null>(null);
  protected readonly avatarError = signal<string | null>(null);
  protected readonly previewSrc = computed(() => this.newAvatar()?.source ?? this.currentAvatar());

  protected readonly bio = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(50), Validators.maxLength(500)],
  });
  protected readonly phoneNumber = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(PHONE_PATTERN)],
  });
  protected readonly country = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  protected readonly timezone = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  protected readonly language = new FormControl('', { nonNullable: true });
  protected readonly yearsOfExperience = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, yearsRange],
  });
  protected readonly linkedInUrl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.pattern(LINKEDIN_PATTERN)],
  });

  protected readonly learningGoals = signal<string[]>(['']);
  protected readonly areasOfInterest = signal<string[]>(['']);
  protected readonly preferredSessionType = signal<MenteePreferredSessionType[]>([]);
  protected readonly areasOfExpertise = signal<string[]>(['']);
  protected readonly skills = signal<string[]>(['']);
  protected readonly availability = signal<Array<{ day: string; frames: string[] }>>([]);

  protected readonly interestOptions = INTEREST_OPTIONS;
  protected readonly expertiseOptions = EXPERTISE_OPTIONS;
  protected readonly countryOptions: SelectOption[] = COUNTRIES.map((c) => ({
    value: c.value,
    label: c.label,
    leading: c.flag,
  }));
  protected readonly languageOptions: SelectOption[] = REGISTRATION_LANGUAGES;
  /** Web labels timezones with their raw IANA names. */
  protected readonly timezoneOptions = signal<SelectOption[]>(
    getTimezoneOptions().map((option) => ({ value: option.value, label: option.value })),
  );

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  ngOnInit(): void {
    void this.load();
  }

  ngOnDestroy(): void {
    cleanupPickedDocument(this.newAvatar());
  }

  /** Web shows one message for both year bounds; required uses the shared wording. */
  protected yearsError(): string | null {
    const control = this.yearsOfExperience;
    return control.touched && control.hasError('yearsRange') ? 'Years of experience must be between 1 and 60' : null;
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    const data = await this.profile.load();
    if (!data) {
      this.toast.error('Failed to load profile data');
    } else {
      this.populate(data);
    }
    this.loading.set(false);
  }

  private populate(data: UserProfile): void {
    const roleProfile = (this.isMentor() ? data.mentorProfile : data.menteeProfile) ?? {};
    this.bio.setValue(roleProfile.bio ?? '');
    this.phoneNumber.setValue(data.phoneNumber || data.user?.phoneNumber || '');
    this.country.setValue(data.country || data.user?.country || '');
    const timezone = data.timezone || data.user?.timezone || '';
    if (timezone && !this.timezoneOptions().some((o) => o.value === timezone)) {
      this.timezoneOptions.update((list) => [...list, { value: timezone, label: timezone }].sort((a, b) => a.value.localeCompare(b.value)));
    }
    this.timezone.setValue(timezone);
    this.language.setValue(data.language || data.user?.language || '');
    const saved = resolveAvatarUrl(data, '');
    this.currentAvatar.set(saved || null);

    if (this.isMentor()) {
      const mentor = data.mentorProfile ?? {};
      this.yearsOfExperience.setValue(typeof mentor.yearsOfExperience === 'number' ? String(mentor.yearsOfExperience) : '');
      this.linkedInUrl.setValue(mentor.linkedInUrl ?? '');
      this.areasOfExpertise.set(rows(mentor.areasOfExpertise));
      this.skills.set(rows(mentor.skills));
      const byDay = new Map((mentor.availability ?? []).map((entry) => [entry.day, entry.timeFrames ?? []]));
      this.availability.set(
        DAYS.map((day) => ({
          day: day.charAt(0).toUpperCase() + day.slice(1),
          frames: sortFrames((byDay.get(day) ?? []) as TimeFrameInterface[]).map(formatTimeRange),
        })),
      );
    } else {
      const mentee = data.menteeProfile ?? {};
      this.learningGoals.set(rows(mentee.learningGoals));
      this.areasOfInterest.set(rows(mentee.areasOfInterest));
      const types = mentee.preferredSessionType;
      this.preferredSessionType.set(
        (Array.isArray(types) ? types : types ? [types] : []) as MenteePreferredSessionType[],
      );
    }
  }

  protected async chooseAvatar(): Promise<void> {
    try {
      const picked = await pickAvatar();
      if (!picked) return;
      cleanupPickedDocument(this.newAvatar());
      this.newAvatar.set(picked);
      this.avatarError.set(null);
    } catch (error) {
      this.avatarError.set(
        error instanceof AvatarValidationError ? error.message : 'Failed to load image. Please try another file.',
      );
    }
  }

  protected removeAvatar(): void {
    if (this.newAvatar()) {
      cleanupPickedDocument(this.newAvatar());
      this.newAvatar.set(null);
    } else {
      this.currentAvatar.set(null);
    }
  }

  protected openAvailability(): void {
    this.router.navigate(['/home', 'availability'], { clearHistory: true });
  }

  protected cancel(): void {
    this.router.back();
  }

  /** Web submit checks, in the web's order. */
  private validate(): string | null {
    const controls = this.isMentor()
      ? [this.bio, this.phoneNumber, this.country, this.timezone, this.yearsOfExperience, this.linkedInUrl]
      : [this.bio, this.phoneNumber, this.country, this.timezone];
    const listsValid = this.isMentor()
      ? isTextListValid(this.areasOfExpertise(), true) && isTextListValid(this.skills(), false)
      : isTextListValid(this.learningGoals(), true) && isTextListValid(this.areasOfInterest(), true);
    if (controls.some((c) => c.invalid) || !listsValid) {
      controls.forEach((c) => c.markAsTouched());
      return 'Please fix the highlighted fields before updating.';
    }
    if (this.isMentor()) {
      if (!filled(this.areasOfExpertise()).length) return 'Please add at least one area of expertise';
      return null;
    }
    if (!filled(this.learningGoals()).length) return 'Please add at least one learning goal';
    if (!filled(this.areasOfInterest()).length) return 'Please add at least one area of interest';
    if (!this.preferredSessionType().length) return 'Please select at least one preferred session type';
    return null;
  }

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    const problem = this.validate();
    if (problem) {
      this.toast.error(problem);
      return;
    }
    const userId = this.sessionStore.session()?.user.id;
    if (!userId) {
      this.toast.error('User session not found. Please login again.');
      this.session.signOut();
      return;
    }

    const common = {
      bio: this.bio.value,
      phoneNumber: this.phoneNumber.value,
      country: this.country.value,
      timezone: this.timezone.value,
      language: this.language.value,
    };
    const fields = this.isMentor()
      ? mentorEditFields(userId, {
          ...common,
          yearsOfExperience: Number(this.yearsOfExperience.value),
          linkedInUrl: this.linkedInUrl.value,
          areasOfExpertise: this.areasOfExpertise(),
          skills: this.skills(),
        })
      : menteeEditFields(userId, {
          ...common,
          learningGoals: this.learningGoals(),
          areasOfInterest: this.areasOfInterest(),
          preferredSessionType: this.preferredSessionType(),
        });

    this.saving.set(true);
    try {
      await this.saver.send(
        userId,
        fields,
        this.newAvatar(),
        this.isMentor() ? 'Failed to update mentor profile' : 'Failed to update profile',
      );
      this.postLogin.updateUser(this.isMentor() ? { isMentorProfileComplete: true } : { isProfileComplete: true });
      this.toast.success('Profile updated successfully!');
      // Header avatar and booking times follow the saved profile (web navbar refetches).
      await this.profile.load();
      this.router.back();
    } catch (error) {
      const setupError = error as Partial<SetupError>;
      if (!setupError?.sessionExpired) {
        this.toast.error(setupError?.message || 'Failed to update profile. Please try again.', 'Error');
      }
    } finally {
      this.saving.set(false);
    }
  }
}

/** At least one (possibly empty) row, as the web form arrays. */
function rows(values: string[] | null | undefined): string[] {
  return values?.length ? [...values] : [''];
}

function filled(values: string[]): string[] {
  return values.map((v) => v.trim()).filter(Boolean);
}
