import { Component, NO_ERRORS_SCHEMA, computed, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { NativeScriptCommonModule, NativeScriptFormsModule } from '@nativescript/angular';
import { EXPERTISE_OPTIONS } from '@gurokonekt/utils';
import type { UserAvailabilityInterface } from '@gurokonekt/models/interfaces/user/user.model';
import { StepperComponent } from '../../shared/ui/stepper.component';
import { SetupHeaderComponent, SetupStepHeadingComponent, SetupStepNavComponent } from './components/setup-chrome.component';
import { SetupAvatarComponent, SetupBioComponent, SetupTextListComponent } from './components/setup-fields.component';
import { isTextListValid } from './components/text-list.validation';
import { WeeklyAvailabilityComponent } from './components/weekly-availability.component';
import { SetupPageBase, cleanList } from './setup-page.base';

/** Mirrors apps/web/src/app/features/mentor/pages/mentor-post-login-page. */
@Component({
  selector: 'gk-mentor-setup',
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
    WeeklyAvailabilityComponent,
  ],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './mentor-setup.component.html',
  styleUrls: ['./profile-setup.css'],
})
export class MentorSetupComponent extends SetupPageBase {
  protected readonly steps = ['About You', 'Topics & Skills', 'Availability'];
  protected readonly expertiseOptions = EXPERTISE_OPTIONS;

  protected readonly areasOfExpertise = signal<string[]>(['']);
  protected readonly skills = signal<string[]>(['']);
  protected readonly availability = signal<UserAvailabilityInterface[]>([]);

  protected readonly step2Valid = computed(
    () => isTextListValid(this.areasOfExpertise(), true) && isTextListValid(this.skills(), false),
  );
  protected readonly step3Valid = computed(() => this.availability().some((day) => day.timeFrames.length > 0));

  protected canProceed(): boolean {
    this.bioLength();
    switch (this.currentStep()) {
      case 1:
        return this.step1Valid();
      case 2:
        return this.step2Valid();
      default:
        return this.step3Valid();
    }
  }

  protected async submit(): Promise<void> {
    if (!this.avatar()) {
      this.preSubmit();
      return;
    }
    if (!this.step3Valid()) {
      this.toast.error('Please set at least one availability slot');
      this.goTo(3);
      return;
    }
    const userId = this.preSubmit();
    const avatar = this.avatar();
    if (!userId || !avatar) return;

    this.isLoading.set(true);
    try {
      await this.setupService.saveMentor(
        userId,
        {
          bio: this.bio.value.trim(),
          areasOfExpertise: cleanList(this.areasOfExpertise()),
          skills: cleanList(this.skills()),
          availability: this.availability(),
        },
        avatar,
      );
      await this.finish('Mentor profile setup completed successfully!', { isMentorProfileComplete: true });
    } catch (error) {
      this.showSubmitError(error, 'Failed to setup mentor profile. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
