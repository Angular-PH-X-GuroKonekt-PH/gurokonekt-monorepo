import { Component, NO_ERRORS_SCHEMA, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Page, Utils } from '@nativescript/core';
import { environment } from '../../../../environments/environment';
import { RegistrationRole, RegistrationStore } from '../../../../core/auth/registration.store';
import { ScreenService } from '../../../../core/layout/screen.service';

interface ConfirmationContent {
  welcomeMessage: string;
  nextSteps: string[];
}

/** Copy from apps/web registration-confirmation.page.ts. */
const CONTENT: Record<RegistrationRole, ConfirmationContent> = {
  mentee: {
    welcomeMessage:
      'We are glad you are joining us as a mentee. Your registration has been received and you are almost ready to start learning!',
    nextSteps: [
      'Verify your email so you can sign in.',
      'Complete your profile to personalize your experience.',
      'Browse available mentors and book your first session.',
    ],
  },
  mentor: {
    welcomeMessage:
      'We are glad you are joining us as a mentor. Your application has been received and our team will review your profile soon.',
    nextSteps: [
      'Verify your email so you can sign in.',
      'Our team reviews your profile and documents.',
      'You will receive an email when your account is approved.',
    ],
  },
};

/** Google registrations skip email verification and sign in with Google. */
const GOOGLE_CONTENT: Record<RegistrationRole, ConfirmationContent> = {
  mentee: {
    welcomeMessage: CONTENT.mentee.welcomeMessage,
    nextSteps: [
      'Sign in with the same Google account using "Continue with Google".',
      'Complete your profile to personalize your experience.',
      'Browse available mentors and book your first session.',
    ],
  },
  mentor: {
    welcomeMessage: CONTENT.mentor.welcomeMessage,
    nextSteps: [
      'Our team reviews your profile and documents.',
      'You will receive an email when your account is approved.',
      'Then sign in with the same Google account using "Continue with Google".',
    ],
  },
};

@Component({
  selector: 'gk-registration-confirmation',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout class="page-gradient">
      <ScrollView>
        <StackLayout [width]="screen.contentWidth()" horizontalAlignment="center" class="py-8" [class.px-4]="!screen.isTablet()">
          <StackLayout class="confirm-card bg-white border-2 border-gray-100" [class.confirm-card-tablet]="screen.isTablet()">
            <Label text="✓" class="check-circle text-2xl font-bold text-green-600 text-center" horizontalAlignment="center"></Label>

            <Label class="text-2xl font-bold text-gray-900 text-center mt-5" textWrap="true">
              <FormattedString>
                <Span text="Welcome to "></Span>
                <Span text="Guro" color="#1E3A8A"></Span>
                <Span text="Konekt" color="#F97316"></Span>
                <Span text="!"></Span>
              </FormattedString>
            </Label>
            <Label [text]="content().welcomeMessage" class="text-sm text-gray-600 text-center mt-3" textWrap="true" lineHeight="4"></Label>

            @if (!viaGoogle) {
              <StackLayout class="verify-box mt-6">
                <Label text="Verify your email" class="font-medium text-sm verify-title"></Label>
                <Label
                  text="For now, please verify your email address before logging in. Check your inbox for a message from GuroKonekt and follow the verification link. If you do not see it, check your spam folder."
                  class="text-sm text-gray-700 mt-2"
                  textWrap="true"
                  lineHeight="3"
                ></Label>
                @if (store.lastRegisteredEmail()) {
                  <Label class="text-sm mt-3" textWrap="true">
                    <FormattedString>
                      <Span text="Sent to: " color="#4B5563"></Span>
                      <Span [text]="store.lastRegisteredEmail()" class="font-medium" color="#111827"></Span>
                    </FormattedString>
                  </Label>
                }
              </StackLayout>
            }

            <StackLayout class="next-box mt-6">
              <Label text="What happens next" class="font-medium text-sm next-title"></Label>
              @for (step of content().nextSteps; track step) {
                <GridLayout columns="auto, *" class="mt-2">
                  <Label col="0" text="•" class="text-sm text-orange-400 mr-2"></Label>
                  <Label col="1" [text]="step" class="text-sm text-gray-600" textWrap="true"></Label>
                </GridLayout>
              }
            </StackLayout>

            <Button text="Back to Login  ›" class="btn-primary mt-8" horizontalAlignment="center" (tap)="backToLogin()"></Button>
          </StackLayout>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  `,
  styles: [
    `
      .confirm-card {
        border-radius: 24;
        padding: 32 24;
        box-shadow: 0 12 24 rgba(0, 0, 0, 0.08);
      }
      .confirm-card-tablet {
        padding: 48;
      }
      .check-circle {
        width: 56;
        height: 56;
        border-radius: 28;
        background-color: #dcfce7;
        padding-top: 10;
      }
      .verify-box {
        padding: 20;
        border-radius: 12;
        border-width: 1 1 1 4;
        border-color: #fed7aa #fed7aa #fed7aa #f97316;
        background-color: #fff7ed;
      }
      .verify-title {
        color: #7c2d12;
      }
      .next-box {
        padding: 20;
        border-radius: 12;
        border-width: 1;
        border-color: #dbeafe;
        background-color: #f5f9ff;
      }
      .next-title {
        color: #1e3a8a;
      }
    `,
  ],
})
export class RegistrationConfirmationComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(RouterExtensions);
  protected readonly store = inject(RegistrationStore);
  protected readonly screen = inject(ScreenService);

  private readonly role: RegistrationRole =
    this.route.snapshot.paramMap.get('role') === 'mentor' ? 'mentor' : 'mentee';
  protected readonly viaGoogle = this.route.snapshot.queryParamMap.get('via') === 'google';
  protected readonly content = computed(() => (this.viaGoogle ? GOOGLE_CONTENT : CONTENT)[this.role]);

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  protected backToLogin(): void {
    // Mobile log in isn't built yet: open the web login and reset the app to the start.
    Utils.openUrl(`${environment.webAppUrl}/login`);
    this.router.navigate(['/register'], { clearHistory: true });
  }
}
