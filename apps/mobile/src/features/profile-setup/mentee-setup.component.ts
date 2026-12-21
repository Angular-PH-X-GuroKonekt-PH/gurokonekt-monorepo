import { Component, NO_ERRORS_SCHEMA, computed, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { NativeScriptCommonModule, NativeScriptFormsModule } from '@nativescript/angular';
import type { MenteePreferredSessionType } from '@gurokonekt/models/interfaces/user/user.model';
import { StepperComponent } from '../../shared/ui/stepper.component';
import { SetupHeaderComponent, SetupStepHeadingComponent, SetupStepNavComponent } from './components/setup-chrome.component';
import {
  SetupAvatarComponent,
  SetupBioComponent,
  SetupSessionTypesComponent,
  SetupTextListComponent,
} from './components/setup-fields.component';
import { isTextListValid } from './components/text-list.validation';
import { INTEREST_OPTIONS } from './interest.constants';
import { SetupPageBase, cleanList } from './setup-page.base';

/** Mirrors apps/web/src/app/features/mentee/pages/mentee-post-login-page. */
@Component({
  selector: 'gk-mentee-setup',
  imports: [
    NativeScriptCommonModule,
    NativeScriptFormsModule,
    ReactiveFormsModule,
    StepperComponent,
    SetupHeaderComponent,
    SetupStepHeadingComponent,
    SetupStepNavComponent,
    SetupAvatarComponent,
    SetupBioComponent,
    SetupTextListComponent,
    SetupSessionTypesComponent,
  ],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './mentee-setup.component.html',
  styleUrls: ['./profile-setup.css'],
})
export class MenteeSetupComponent extends SetupPageBase {
  protected readonly steps = ['Basic Info', 'Interests & Goals'];
  protected readonly interestOptions = INTEREST_OPTIONS;

  protected readonly learningGoals = signal<string[]>(['']);
  protected readonly areasOfInterest = signal<string[]>(['']);
  protected readonly preferredSessionType = signal<MenteePreferredSessionType[]>([]);

  protected readonly step2Valid = computed(
    () =>
      isTextListValid(this.learningGoals(), true) &&
      isTextListValid(this.areasOfInterest(), true) &&
      this.preferredSessionType().length > 0,
  );

  protected canProceed(): boolean {
    // bioLength() keeps this re-evaluated as the bio changes.
    this.bioLength();
    return this.currentStep() === 1 ? this.step1Valid() : this.step2Valid();
  }

  protected async submit(): Promise<void> {
    const userId = this.preSubmit();
    const avatar = this.avatar();
    if (!userId || !avatar) return;

    this.isLoading.set(true);
    try {
      await this.setupService.saveMentee(
        userId,
        {
          bio: this.bio.value.trim(),
          learningGoals: cleanList(this.learningGoals()),
          areasOfInterest: cleanList(this.areasOfInterest()),
          preferredSessionType: this.preferredSessionType(),
        },
        avatar,
      );
      await this.finish('Profile setup completed successfully!', { isProfileComplete: true });
    } catch (error) {
      this.showSubmitError(error, 'Failed to setup profile. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
