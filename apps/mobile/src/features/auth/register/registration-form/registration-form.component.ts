import { Component, NO_ERRORS_SCHEMA, NgZone, OnDestroy, ViewChild, ElementRef, computed, effect, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NativeScriptCommonModule, NativeScriptFormsModule, RouterExtensions } from '@nativescript/angular';
import { AndroidActivityBackPressedEventData, Application, Dialogs, Page, ScrollView, Utils } from '@nativescript/core';
import {
  COUNTRIES,
  EXPERTISE_OPTIONS,
  REGISTRATION_LANGUAGES,
  REGISTRATION_LIMITS,
  VALIDATION_PATTERNS,
  detectCountryFromPhone,
  formatPhoneToE164,
  getCountryDisplayName,
  validateDocumentFile,
} from '@gurokonekt/utils';
import { environment } from '../../../../environments/environment';
import { AuthApiService, RegistrationError } from '../../../../core/auth/auth-api.service';
import { RegistrationRole, RegistrationStore } from '../../../../core/auth/registration.store';
import { getDeviceTimezone, getTimezoneOptions } from '../../../../core/device/device-timezone';
import {
  PickedDocument,
  cleanupPickedDocument,
  pickDocumentFile,
  pickPhoto,
} from '../../../../core/files/picked-document';
import { ScreenService } from '../../../../core/layout/screen.service';
import { PhoneFieldComponent } from '../../../../shared/ui/phone-field.component';
import { SelectOption } from '../../../../shared/ui/select-modal.component';
import { SelectFieldComponent } from '../../../../shared/ui/select-field.component';
import { StepNavComponent } from '../../../../shared/ui/step-nav.component';
import { StepperComponent } from '../../../../shared/ui/stepper.component';
import { TextFieldComponent } from '../../../../shared/ui/text-field.component';
import { ToastService } from '../../../../shared/ui/toast.service';
import { RegistrationHeaderComponent } from '../registration-header.component';

const MAX_DOCUMENT_SIZE_BYTES = REGISTRATION_LIMITS.MAX_FILE_SIZE_MB * 1024 * 1024;
const SUCCESS_MESSAGE =
  'Thank you for joining GuroKonekt! We have sent you an email to verify your account.';

interface RoleConfig {
  title: string;
  subtitle: string;
  stepTitles: string[];
  stepDescriptions: (google: boolean) => string[];
  countryHint: string;
  submitLabel: string;
  submitLoadingLabel: string;
}

/** Titles and copy from the web mentee/mentor registration pages. */
const ROLE_CONFIG: Record<RegistrationRole, RoleConfig> = {
  mentee: {
    title: 'Mentee Registration',
    subtitle: 'Join our community of mentors and mentees',
    stepTitles: ['Personal Information', 'Account Security', 'Location & Language', 'Confirmation'],
    stepDescriptions: (google) => [
      'Tell us about yourself',
      google ? 'Secured with Google' : 'Create a secure password',
      'Location & preferences',
      'Review and accept terms',
    ],
    countryHint: 'This will help us match you with local mentors',
    submitLabel: 'Create Account',
    submitLoadingLabel: 'Creating Account...',
  },
  mentor: {
    title: 'Mentor Registration',
    subtitle: 'Share your expertise and help mentees grow',
    stepTitles: ['Personal Information', 'Security', 'Location', 'Professional Details', 'Review & Confirm'],
    stepDescriptions: (google) => [
      'Basic details & contact',
      google ? 'Secured with Google' : 'Set your password',
      'Country & timezone',
      'Share your expertise',
      'Review & accept terms',
    ],
    countryHint: 'This will help us match you with local mentees',
    submitLabel: 'Submit for Review',
    submitLoadingLabel: 'Submitting...',
  },
};

/** Group validator: confirmPassword must equal password (web CustomValidators.passwordMatchValidator). */
const passwordMatchValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
};

function isValidOrLocked(control: AbstractControl | null): boolean {
  return !!control && (control.valid || control.disabled);
}

@Component({
  selector: 'gk-registration-form',
  imports: [
    NativeScriptCommonModule,
    NativeScriptFormsModule,
    ReactiveFormsModule,
    RegistrationHeaderComponent,
    StepperComponent,
    StepNavComponent,
    TextFieldComponent,
    SelectFieldComponent,
    PhoneFieldComponent,
  ],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './registration-form.component.html',
  styleUrls: ['./registration-form.component.css'],
})
export class RegistrationFormComponent implements OnDestroy {
  private readonly router = inject(RouterExtensions);
  private readonly zone = inject(NgZone);
  private readonly authApi = inject(AuthApiService);
  private readonly toast = inject(ToastService);
  protected readonly store = inject(RegistrationStore);
  protected readonly screen = inject(ScreenService);

  @ViewChild('scroll', { static: false }) private scrollRef?: ElementRef<ScrollView>;

  protected readonly role: RegistrationRole =
    inject(ActivatedRoute).snapshot.data['role'] === 'mentor' ? 'mentor' : 'mentee';
  protected readonly isMentor = this.role === 'mentor';
  protected readonly config = ROLE_CONFIG[this.role];
  protected readonly totalSteps = this.config.stepTitles.length;

  protected readonly currentStep = signal(1);
  protected readonly isSubmitting = signal(false);
  protected readonly submissionError = signal<string | null>(null);
  protected readonly googleRegistration = this.store.googleRegistration;
  protected readonly stepDescriptions = computed(() =>
    this.config.stepDescriptions(!!this.googleRegistration()),
  );

  // --- Form -----------------------------------------------------------------

  protected readonly form = new FormGroup(
    {
      firstName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
      middleName: new FormControl('', { nonNullable: true }),
      lastName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
      suffix: new FormControl('', { nonNullable: true }),
      email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
      phoneNumber: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(VALIDATION_PATTERNS.PHONE)],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8), Validators.pattern(VALIDATION_PATTERNS.PASSWORD)],
      }),
      confirmPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      country: new FormControl('PH', { nonNullable: true, validators: [Validators.required] }),
      timezone: new FormControl(getDeviceTimezone(), { nonNullable: true, validators: [Validators.required] }),
      language: new FormControl('en', { nonNullable: true }),
      // Mentor-only fields; removed below for mentees so they don't affect validity.
      yearsOfExperience: new FormControl<string>('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.min(REGISTRATION_LIMITS.MIN_EXPERIENCE),
          Validators.max(REGISTRATION_LIMITS.MAX_EXPERIENCE),
        ],
      }),
      linkedInUrl: new FormControl('', {
        nonNullable: true,
        validators: [Validators.pattern(VALIDATION_PATTERNS.LINKEDIN_URL)],
      }),
      acceptTerms: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
    },
    { validators: passwordMatchValidator },
  );

  protected readonly controls = this.form.controls;

  // --- Options ----------------------------------------------------------------

  protected readonly countryOptions: SelectOption[] = COUNTRIES.map((country) => ({
    value: country.value,
    label: country.label,
    leading: country.flag,
  }));
  protected readonly timezoneOptions: SelectOption[] = getTimezoneOptions();
  protected readonly languageOptions: SelectOption[] = REGISTRATION_LANGUAGES;

  // --- Mentor: expertise + document ---------------------------------------------

  protected readonly maxAreasOfExpertise = REGISTRATION_LIMITS.MAX_EXPERTISE_AREAS;
  protected readonly expertise = signal<string[]>([]);
  protected readonly expertiseDraft = new FormControl('', { nonNullable: true });
  protected readonly expertiseError = signal<string | null>(null);
  protected readonly expertiseTouched = signal(false);
  protected readonly expertiseSuggestions = computed(() =>
    EXPERTISE_OPTIONS.filter((option) => !this.expertise().some((area) => area.toLowerCase() === option.toLowerCase())),
  );

  protected readonly document = signal<PickedDocument | null>(null);
  protected readonly documentError = signal<string | null>(null);
  protected readonly documentTouched = signal(false);

  private backPressedHandler?: (args: AndroidActivityBackPressedEventData) => void;

  constructor() {
    inject(Page).actionBarHidden = true;

    if (!this.isMentor) {
      this.form.removeControl('yearsOfExperience' as never);
      this.form.removeControl('linkedInUrl' as never);
    }

    this.setupCountryAutoFill();
    this.setupGoogleMode();
    this.setupAndroidBack();
  }

  ngOnDestroy(): void {
    if (__ANDROID__ && this.backPressedHandler) {
      Application.android.off(Application.android.activityBackPressedEvent, this.backPressedHandler);
    }
  }

  // --- Layout -----------------------------------------------------------------

  protected onLayout(args: { object: { getActualSize(): { width: number; height: number } } }): void {
    const size = args.object.getActualSize();
    this.screen.updateFromSize(size.width, size.height);
  }

  private scrollToTop(): void {
    this.scrollRef?.nativeElement?.scrollToVerticalOffset(0, false);
  }

  // --- Behaviour ported from the web base registration component ---------------

  /** Country follows the phone number's dial code (web setupFormAutoPopulation). */
  private setupCountryAutoFill(): void {
    this.controls.phoneNumber.valueChanges.subscribe((phoneNumber) => {
      if (!phoneNumber?.trim()) return;
      const detected = detectCountryFromPhone(phoneNumber);
      if (detected && detected !== this.controls.country.value) {
        this.controls.country.setValue(detected, { emitEvent: false });
      }
    });
  }

  /**
   * Google mode (web useGoogleRegistration): prefill the name, lock the email
   * to the Google address and switch the password fields off.
   */
  private setupGoogleMode(): void {
    let googleEmail: string | null = null;
    effect(() => {
      const context = this.googleRegistration();
      const { email, password, confirmPassword, firstName, lastName } = this.controls;
      if (context) {
        this.form.patchValue({
          email: context.prefill.email,
          password: '',
          confirmPassword: '',
          ...(firstName.value ? {} : { firstName: context.prefill.firstName ?? '' }),
          ...(lastName.value ? {} : { lastName: context.prefill.lastName ?? '' }),
        });
        googleEmail = context.prefill.email;
        email.disable();
        password.disable();
        confirmPassword.disable();
        return;
      }
      email.enable();
      password.enable();
      confirmPassword.enable();
      if (googleEmail && email.value === googleEmail) email.reset('');
      googleEmail = null;
    });
  }

  /** Android back goes to the previous step before leaving the form. */
  private setupAndroidBack(): void {
    if (!__ANDROID__) return;
    this.backPressedHandler = (args) => {
      if (this.currentStep() > 1 && !this.isSubmitting()) {
        args.cancel = true;
        this.zone.run(() => this.previousStep());
      }
    };
    Application.android.on(Application.android.activityBackPressedEvent, this.backPressedHandler);
  }

  // --- Steps --------------------------------------------------------------------

  protected isCurrentStepValid(): boolean {
    const c = this.controls;
    switch (this.currentStep()) {
      case 1:
        return c.firstName.valid && c.lastName.valid && isValidOrLocked(c.email) && c.phoneNumber.valid;
      case 2:
        if (this.googleRegistration()) return true;
        return c.password.valid && c.confirmPassword.valid && !this.form.hasError('passwordMismatch');
      case 3:
        return c.country.valid && c.timezone.valid;
      case 4:
        return this.isMentor ? this.isProfessionalStepValid() : c.acceptTerms.valid;
      case 5:
        return c.acceptTerms.valid;
      default:
        return this.form.valid;
    }
  }

  private isProfessionalStepValid(): boolean {
    const linkedIn = this.controls.linkedInUrl;
    const areas = this.expertise();
    return (
      areas.length >= REGISTRATION_LIMITS.MIN_EXPERTISE_AREAS &&
      areas.length <= REGISTRATION_LIMITS.MAX_EXPERTISE_AREAS &&
      this.controls.yearsOfExperience.valid &&
      (!linkedIn.value || linkedIn.valid) &&
      !!this.document()
    );
  }

  protected nextStep(): void {
    if (!this.isCurrentStepValid()) {
      this.touchCurrentStep();
      return;
    }
    if (this.currentStep() < this.totalSteps) {
      this.currentStep.update((step) => step + 1);
      this.scrollToTop();
    }
  }

  protected previousStep(): void {
    if (this.currentStep() > 1) {
      this.submissionError.set(null);
      this.currentStep.update((step) => step - 1);
      this.scrollToTop();
    }
  }

  protected goToStep(step: number): void {
    if (step >= 1 && step <= this.currentStep()) {
      if (step < this.currentStep()) this.submissionError.set(null);
      this.currentStep.set(step);
      this.scrollToTop();
    }
  }

  /** Show errors for every field in the current step (web disables Next instead; on touch we explain why). */
  private touchCurrentStep(): void {
    const c = this.controls;
    const byStep: Record<number, AbstractControl[]> = {
      1: [c.firstName, c.lastName, c.email, c.phoneNumber],
      2: [c.password, c.confirmPassword],
      3: [c.country, c.timezone],
    };
    if (this.isMentor) {
      byStep[4] = [c.yearsOfExperience, c.linkedInUrl];
      byStep[5] = [c.acceptTerms];
      if (this.currentStep() === 4) {
        this.expertiseTouched.set(true);
        this.documentTouched.set(true);
      }
    } else {
      byStep[4] = [c.acceptTerms];
    }
    (byStep[this.currentStep()] ?? []).forEach((control) => control.markAsTouched());
  }

  protected backToRoleSelection(): void {
    this.submissionError.set(null);
    if (this.router.canGoBack()) {
      this.router.back();
    } else {
      this.router.navigate(['/register'], { clearHistory: true });
    }
  }

  protected openLogin(): void {
    // Mobile log in isn't built yet; send people to the web app.
    Utils.openUrl(`${environment.webAppUrl}/login`);
  }

  protected passwordMismatchError(): string | null {
    const confirm = this.controls.confirmPassword;
    return confirm.touched && this.form.hasError('passwordMismatch') ? 'Passwords do not match' : null;
  }

  // --- Mentor: expertise ------------------------------------------------------------

  protected addExpertise(value?: string): void {
    const area = (value ?? this.expertiseDraft.value).trim();
    this.expertiseTouched.set(true);
    if (!area) return;
    if (area.length < 2) {
      this.expertiseError.set('Areas of expertise must be at least 2 characters');
      return;
    }
    if (this.expertise().length >= this.maxAreasOfExpertise) {
      this.expertiseError.set(`Maximum ${this.maxAreasOfExpertise} items allowed`);
      return;
    }
    if (this.expertise().some((existing) => existing.toLowerCase() === area.toLowerCase())) {
      this.expertiseError.set('You already added this area');
      return;
    }
    this.expertise.update((list) => [...list, area]);
    this.expertiseError.set(null);
    if (value === undefined) this.expertiseDraft.setValue('');
  }

  protected removeExpertise(area: string): void {
    this.expertise.update((list) => list.filter((item) => item !== area));
    this.expertiseError.set(null);
  }

  protected expertiseRequiredError(): string | null {
    if (this.expertiseError()) return this.expertiseError();
    return this.expertiseTouched() && this.expertise().length === 0 ? 'Areas of expertise is required' : null;
  }

  // --- Mentor: verification document -------------------------------------------------

  protected async chooseDocument(): Promise<void> {
    this.documentTouched.set(true);
    const choice = await Dialogs.action({
      title: 'Upload Verification Document',
      message: 'PDF, PNG, or JPEG, max 10MB',
      cancelButtonText: 'Cancel',
      actions: ['Choose from Photos', 'Choose PDF or File'],
    });

    let picked: PickedDocument | null = null;
    try {
      if (choice === 'Choose from Photos') picked = await pickPhoto();
      else if (choice === 'Choose PDF or File') picked = await pickDocumentFile();
      else return;
    } catch (error: any) {
      this.zone.run(() => this.documentError.set(error?.message || 'Could not open the picker. Please try again.'));
      return;
    }

    this.zone.run(() => {
      if (!picked) return;
      const result = validateDocumentFile(picked, MAX_DOCUMENT_SIZE_BYTES);
      if ('error' in result) {
        this.documentError.set(result.error);
        cleanupPickedDocument(picked);
        this.clearDocument(false);
        return;
      }
      this.documentError.set(null);
      this.submissionError.set(null);
      cleanupPickedDocument(this.document());
      this.document.set(picked);
    });
  }

  protected clearDocument(resetError = true): void {
    cleanupPickedDocument(this.document());
    this.document.set(null);
    if (resetError) this.documentError.set(null);
  }

  protected formatFileSize(bytes: number): string {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }

  // --- Review helpers -------------------------------------------------------------------

  protected fullName(): string {
    const { firstName, middleName, lastName, suffix } = this.form.getRawValue();
    const name = [firstName, middleName, lastName].map((part) => part?.trim()).filter(Boolean).join(' ');
    return suffix?.trim() ? `${name}, ${suffix.trim()}` : name;
  }

  protected countryLabel(): string {
    const value = this.controls.country.value;
    return value ? getCountryDisplayName(value) : 'Not specified';
  }

  protected languageLabel(): string {
    const value = this.controls.language.value;
    return REGISTRATION_LANGUAGES.find((language) => language.value === value)?.label ?? 'English';
  }

  protected toggleTerms(): void {
    const control = this.controls.acceptTerms;
    control.setValue(!control.value);
    control.markAsTouched();
  }

  protected openTerms(): void {
    Utils.openUrl(`${environment.landingPageUrl}/terms-and-conditions`);
  }

  protected openPrivacy(): void {
    Utils.openUrl(`${environment.landingPageUrl}/privacy-policy`);
  }

  protected openLinkedIn(): void {
    const url = this.controls.linkedInUrl.value;
    if (url) Utils.openUrl(url);
  }

  // --- Submit ------------------------------------------------------------------------------

  protected isSubmitDisabled(): boolean {
    if (this.isSubmitting() || this.form.invalid) return true;
    return this.isMentor && !this.isProfessionalStepValid();
  }

  protected async submit(): Promise<void> {
    if (this.isSubmitDisabled()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.submissionError.set(null);
    const google = this.googleRegistration();
    const raw = this.form.getRawValue();
    const country = raw.country || 'PH';
    const common = {
      firstName: raw.firstName.trim(),
      middleName: raw.middleName.trim() || undefined,
      lastName: raw.lastName.trim(),
      suffix: raw.suffix.trim() || undefined,
      phoneNumber: formatPhoneToE164(raw.phoneNumber, country),
      country: raw.country,
      timezone: raw.timezone,
      language: raw.language || 'en',
    };
    const doc = this.document();
    const mentorFields = this.isMentor
      ? {
          yearsOfExperience: Number(raw.yearsOfExperience),
          linkedInUrl: raw.linkedInUrl || undefined,
          areasOfExpertise: this.expertise().map((area) => area.trim()).filter(Boolean),
          files: doc ? [doc] : [],
        }
      : null;

    try {
      if (google) {
        const tokens = { registrationToken: google.registrationToken, refreshToken: google.refreshToken };
        if (mentorFields) {
          await this.authApi.registerMentorWithGoogle({ ...tokens, ...common, ...mentorFields });
        } else {
          await this.authApi.registerMenteeWithGoogle({ ...tokens, ...common });
        }
        this.onSuccess(google.prefill.email, true);
        return;
      }

      const email = raw.email.toLowerCase().trim();
      const credentials = {
        email,
        password: raw.password,
        confirmPassword: raw.confirmPassword,
        emailRedirectTo: this.buildVerifyEmailRedirectUrl(email),
      };
      if (mentorFields) {
        await this.authApi.registerMentor({ ...common, ...credentials, ...mentorFields });
      } else {
        await this.authApi.registerMentee({ ...common, ...credentials });
      }
      this.onSuccess(email, false);
    } catch (error: any) {
      this.onError(error as RegistrationError);
    } finally {
      this.isSubmitting.set(false);
    }
  }

  /**
   * Native apps send no Origin header, so the API can't infer where the
   * verification link should point; send the web app's verify-email page
   * (with the email for expired-link resends, like the web app).
   */
  private buildVerifyEmailRedirectUrl(email: string): string {
    return `${environment.webAppUrl}/verify-email?email=${encodeURIComponent(email)}`;
  }

  private onSuccess(email: string, viaGoogle: boolean): void {
    this.store.setLastRegisteredEmail(email);
    if (viaGoogle) this.store.clearGoogleRegistration();
    cleanupPickedDocument(this.document());
    this.toast.success(SUCCESS_MESSAGE, 'Welcome to GuroKonekt!');
    this.router.navigate(['/register', this.role, 'confirmation'], {
      clearHistory: true,
      queryParams: viaGoogle ? { via: 'google' } : {},
      transition: { name: 'fade' },
    });
  }

  private onError(error: RegistrationError): void {
    const message = error?.message || 'An unexpected error occurred. Please try again.';
    // Expired Google registration tokens can't be reused (web clears them on 401).
    if (this.googleRegistration() && error?.status === 401) {
      this.store.clearGoogleRegistration();
    }
    this.submissionError.set(message);
    this.toast.error(message, 'Registration Failed');
  }
}
