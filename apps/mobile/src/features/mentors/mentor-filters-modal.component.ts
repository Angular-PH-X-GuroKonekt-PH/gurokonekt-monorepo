import { Component, NO_ERRORS_SCHEMA, inject, signal } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import { REGISTRATION_LANGUAGES } from '@gurokonekt/utils';
import { MentorSearchFilters } from '../../core/mentor/mentor-search.service';
import { IconComponent } from '../../shared/ui/icon.component';

/** Web mentor-search-filter.constants.ts (rating omitted: the API ignores minRating). */
export const AVAILABILITY_OPTIONS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));
export const EXPERIENCE_OPTIONS: Array<{ label: string; min: number | null; max: number | null }> = [
  { label: 'All', min: null, max: null },
  { label: '0-2 years', min: 0, max: 2 },
  { label: '3-5 years', min: 3, max: 5 },
  { label: '6-10 years', min: 6, max: 10 },
  { label: '10+ years', min: 10, max: null },
];
export const LANGUAGE_OPTIONS = [{ value: '', label: 'All' }, ...REGISTRATION_LANGUAGES];

/**
 * Web mentor-search filter panel as a sheet. Resolves with the new filters on
 * "Search", an empty filter set on "Clear filters", or null when dismissed.
 */
@Component({
  selector: 'gk-mentor-filters-modal',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, *, auto" class="bg-white">
      <GridLayout row="0" columns="*, auto" rows="auto" class="px-5 pt-6 pb-3 header">
        <Label col="0" text="Filters" class="text-xl font-bold text-gray-900" verticalAlignment="center"></Label>
        <GridLayout col="1" width="36" height="36" accessibilityLabel="Close filters" (tap)="close(null)">
          <gk-icon name="close" color="#6B7280" [size]="14"></gk-icon>
        </GridLayout>
      </GridLayout>

      <ScrollView row="1">
        <StackLayout class="px-5 pt-4 pb-6">
          <!-- Expertise -->
          <Label text="EXPERTISE" class="caption"></Label>
          <TextField
            class="input"
            hint="Type expertise and press Enter..."
            accessibilityLabel="Search by expertise"
            returnKeyType="done"
            [text]="expertiseDraft()"
            (textChange)="expertiseDraft.set($event.value)"
            (returnPress)="addChip('expertise')"
          ></TextField>
          <Label text="Type an expertise and press Enter to add it." class="helper"></Label>
          <FlexboxLayout flexWrap="wrap" class="mt-2">
            @for (value of expertise(); track value) {
              <GridLayout columns="auto, auto" rows="auto" class="chip chip-orange" [accessibilityLabel]="'Remove ' + value" (tap)="removeChip('expertise', value)">
                <Label col="0" [text]="value" class="chip-text-orange"></Label>
                <Label col="1" text="  ✕" class="chip-text-orange"></Label>
              </GridLayout>
            }
          </FlexboxLayout>

          <!-- Skills -->
          <Label text="SKILLS" class="caption mt-5"></Label>
          <TextField
            class="input"
            hint="Type skill and press Enter..."
            accessibilityLabel="Search by skill"
            returnKeyType="done"
            [text]="skillDraft()"
            (textChange)="skillDraft.set($event.value)"
            (returnPress)="addChip('skills')"
          ></TextField>
          <Label text="Type a skill and press Enter to add it." class="helper"></Label>
          <FlexboxLayout flexWrap="wrap" class="mt-2">
            @for (value of skills(); track value) {
              <GridLayout columns="auto, auto" rows="auto" class="chip chip-blue" [accessibilityLabel]="'Remove ' + value" (tap)="removeChip('skills', value)">
                <Label col="0" [text]="value" class="chip-text-blue"></Label>
                <Label col="1" text="  ✕" class="chip-text-blue"></Label>
              </GridLayout>
            }
          </FlexboxLayout>

          <!-- Availability -->
          <Label text="AVAILABILITY" class="caption mt-5"></Label>
          <FlexboxLayout flexWrap="wrap">
            @for (option of availabilityOptions; track option.value) {
              <Label [text]="option.label" class="option" [class.option-on]="days().includes(option.value)" (tap)="toggleDay(option.value)"></Label>
            }
          </FlexboxLayout>

          <!-- Experience -->
          <Label text="EXPERIENCE" class="caption mt-5"></Label>
          <FlexboxLayout flexWrap="wrap">
            @for (option of experienceOptions; track option.label) {
              <Label [text]="option.label" class="option" [class.option-on]="option.label === experience()" (tap)="experience.set(option.label)"></Label>
            }
          </FlexboxLayout>

          <!-- Language -->
          <Label text="LANGUAGE" class="caption mt-5"></Label>
          <FlexboxLayout flexWrap="wrap">
            @for (option of languageOptions; track option.value) {
              <Label [text]="option.label" class="option" [class.option-on]="option.value === language()" (tap)="language.set(option.value)"></Label>
            }
          </FlexboxLayout>
        </StackLayout>
      </ScrollView>

      <GridLayout row="2" columns="*, 12, *" rows="auto" class="px-5 py-4 footer">
        <Button col="0" text="Clear filters" class="modal-button modal-secondary" (tap)="clear()"></Button>
        <Button col="2" text="Search" class="modal-button modal-primary" (tap)="apply()"></Button>
      </GridLayout>
    </GridLayout>
  `,
  styles: [
    `
      .header {
        border-bottom-width: 1;
        border-bottom-color: #f3f4f6;
      }
      .footer {
        border-top-width: 1;
        border-top-color: #f3f4f6;
      }
      .caption {
        font-size: 11;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        color: #94a3b8;
        letter-spacing: 0.08;
        margin-bottom: 8;
      }
      .helper {
        font-size: 12;
        color: #6b7280;
        margin-top: 4;
      }
      .input {
        border-radius: 10;
        border-width: 1;
        border-color: #d1d5db;
        padding: 10 12;
        font-size: 14;
      }
      .chip {
        border-radius: 999;
        padding: 5 12;
        margin: 0 6 6 0;
      }
      .chip-orange {
        background-color: #ffedd5;
      }
      .chip-text-orange {
        color: #c2410c;
        font-size: 13;
      }
      .chip-blue {
        background-color: #dbeafe;
      }
      .chip-text-blue {
        color: #1d4ed8;
        font-size: 13;
      }
      .option {
        border-radius: 999;
        border-width: 1;
        border-color: #e5e7eb;
        padding: 7 14;
        margin: 0 8 8 0;
        font-size: 13;
        color: #374151;
      }
      .option-on {
        border-color: #f97316;
        background-color: #fff7ed;
        color: #c2410c;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .modal-button {
        border-radius: 8;
        min-height: 48;
        font-size: 15;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .modal-secondary {
        background-color: #e5e7eb;
        color: #374151;
      }
      .modal-primary {
        background-color: #f97316;
        color: #ffffff;
      }
    `,
  ],
})
export class MentorFiltersModalComponent {
  private readonly params = inject(ModalDialogParams);
  private readonly initial = this.params.context as MentorSearchFilters;

  protected readonly availabilityOptions = AVAILABILITY_OPTIONS;
  protected readonly experienceOptions = EXPERIENCE_OPTIONS;
  protected readonly languageOptions = LANGUAGE_OPTIONS;

  protected readonly expertise = signal([...this.initial.expertise]);
  protected readonly skills = signal([...this.initial.skills]);
  protected readonly days = signal([...this.initial.availabilityDay]);
  protected readonly language = signal(this.initial.language ?? '');
  protected readonly experience = signal(
    EXPERIENCE_OPTIONS.find(
      (o) => o.min === (this.initial.minYearsExperience ?? null) && o.max === (this.initial.maxYearsExperience ?? null),
    )?.label ?? 'All',
  );
  protected readonly expertiseDraft = signal('');
  protected readonly skillDraft = signal('');

  protected addChip(kind: 'expertise' | 'skills'): void {
    const draft = kind === 'expertise' ? this.expertiseDraft : this.skillDraft;
    const list = kind === 'expertise' ? this.expertise : this.skills;
    const value = draft().trim();
    if (value && !list().includes(value)) list.set([...list(), value]);
    draft.set('');
  }

  protected removeChip(kind: 'expertise' | 'skills', value: string): void {
    const list = kind === 'expertise' ? this.expertise : this.skills;
    list.set(list().filter((v) => v !== value));
  }

  protected toggleDay(day: string): void {
    this.days.set(this.days().includes(day) ? this.days().filter((d) => d !== day) : [...this.days(), day]);
  }

  /** Web findMentors also commits text still typed in the chip inputs. */
  protected apply(): void {
    this.addChip('expertise');
    this.addChip('skills');
    const experience = EXPERIENCE_OPTIONS.find((o) => o.label === this.experience()) ?? EXPERIENCE_OPTIONS[0];
    this.close({
      name: this.initial.name ?? null,
      expertise: this.expertise(),
      skills: this.skills(),
      availabilityDay: this.days(),
      language: this.language() || null,
      minYearsExperience: experience.min,
      maxYearsExperience: experience.max,
    });
  }

  protected clear(): void {
    this.close({ name: null, expertise: [], skills: [], availabilityDay: [] });
  }

  protected close(result: MentorSearchFilters | null): void {
    this.params.closeCallback(result);
  }
}
