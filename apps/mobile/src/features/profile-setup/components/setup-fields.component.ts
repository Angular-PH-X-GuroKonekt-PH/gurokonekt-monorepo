import { Component, NO_ERRORS_SCHEMA, computed, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NativeScriptCommonModule, NativeScriptFormsModule } from '@nativescript/angular';
import { mapValidationErrorToMessage } from '@gurokonekt/utils';
import { MenteePreferredSessionType } from '@gurokonekt/models/interfaces/user/user.model';
import { IconComponent } from '../../../shared/ui/icon.component';

/** Web profile-setup-avatar: dashed circle or preview, orange pick button, helper/error text. */
@Component({
  selector: 'gk-setup-avatar',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout horizontalAlignment="center" class="mb-8">
      <GridLayout width="128" height="128" horizontalAlignment="center">
        @if (previewSrc()) {
          <Image [src]="previewSrc()" width="128" height="128" class="avatar-preview" [class.avatar-current]="!previewIsNew()" stretch="aspectFill"></Image>
          <GridLayout
            width="32"
            height="32"
            class="remove-button"
            horizontalAlignment="right"
            verticalAlignment="top"
            [accessibilityLabel]="previewIsNew() ? 'Remove image preview' : 'Remove current picture'"
            (tap)="removed.emit()"
          >
            <gk-icon name="close" color="#ffffff" [size]="12"></gk-icon>
          </GridLayout>
        } @else {
          <GridLayout width="128" height="128" class="avatar-empty">
            <gk-icon name="user" color="#9CA3AF" [size]="56"></gk-icon>
          </GridLayout>
        }
      </GridLayout>

      <GridLayout columns="auto, auto, auto" rows="auto" class="pick-button mt-4" horizontalAlignment="center" (tap)="picked.emit()">
        <gk-icon col="0" name="pencil" color="#ffffff" [size]="16"></gk-icon>
        <Label col="1" [text]="buttonLabel()" class="pick-text ml-2" verticalAlignment="center"></Label>
        @if (required()) {
          <Label col="2" text=" *" class="pick-text" color="#FECACA" verticalAlignment="center"></Label>
        }
      </GridLayout>

      <Label [text]="helperText()" class="text-sm text-gray-500 text-center mt-2" textWrap="true"></Label>
      @if (error()) {
        <Label [text]="error()" class="text-sm text-red-600 text-center mt-1" textWrap="true"></Label>
      }
    </StackLayout>
  `,
  styles: [
    `
      .avatar-preview {
        border-radius: 64;
        border-width: 4;
        border-color: #f97316;
      }
      .avatar-current {
        border-color: #e5e7eb;
      }
      .avatar-empty {
        border-radius: 64;
        border-width: 4;
        border-color: #d1d5db;
        border-style: dashed;
        background-color: #e5e7eb;
      }
      .remove-button {
        border-radius: 16;
        background-color: #ef4444;
      }
      .pick-button {
        border-radius: 999;
        padding: 10 20;
        background-color: #f97316;
      }
      .pick-text {
        color: #ffffff;
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
    `,
  ],
})
export class SetupAvatarComponent {
  readonly previewSrc = input<string | null>(null);
  readonly buttonLabel = input.required<string>();
  readonly error = input<string | null>(null);
  /** Setup wording by default; Edit Profile passes its own. */
  readonly helperText = input('JPG, JPEG or PNG. Max 5MB. Required.');
  readonly required = input(true);
  /** False when showing the saved photo rather than a newly picked one (gray ring). */
  readonly previewIsNew = input(true);
  readonly picked = output<void>();
  readonly removed = output<void>();
}

/** Web profile-setup-bio: 5-row textarea, counter, first validation message once touched. */
@Component({
  selector: 'gk-setup-bio',
  imports: [NativeScriptCommonModule, NativeScriptFormsModule, ReactiveFormsModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout>
      <Label class="text-sm font-semibold text-gray-700 mb-2" textWrap="true">
        <FormattedString>
          <Span [text]="label()"></Span>
          <Span text=" *" color="#EF4444"></Span>
        </FormattedString>
      </Label>
      <TextView
        [formControl]="control()"
        [hint]="placeholder()"
        class="bio-input text-base text-gray-900"
        [class.bio-focused]="focused()"
        [class.bio-error]="showError()"
        (focus)="focused.set(true)"
        (blur)="onBlur()"
      ></TextView>
      @if (showCounter()) {
        <Label [text]="length() + ' / 500 characters (min: 50)'" class="text-sm text-gray-500 mt-2"></Label>
      }
      @if (showError()) {
        <Label [text]="errorMessage()" class="text-sm text-red-600 mt-1" textWrap="true"></Label>
      }
    </StackLayout>
  `,
  styles: [
    `
      .bio-input {
        height: 140;
        border-radius: 8;
        border-width: 2;
        border-color: #e5e7eb;
        padding: 12 16;
        background-color: #ffffff;
      }
      .bio-focused {
        border-color: #f97316;
      }
      .bio-error {
        border-color: #ef4444;
      }
    `,
  ],
})
export class SetupBioComponent {
  readonly control = input.required<FormControl<string>>();
  readonly label = input.required<string>();
  readonly placeholder = input('');
  /** Bumped by the page when the value changes, so the counter updates. */
  readonly length = input(0);
  /** Edit Profile has no counter (web). */
  readonly showCounter = input(true);

  protected readonly focused = signal(false);

  protected onBlur(): void {
    this.focused.set(false);
    this.control().markAsTouched();
  }

  protected showError(): boolean {
    return this.control().touched && this.control().invalid;
  }

  protected errorMessage(): string {
    const errors = this.control().errors;
    return errors ? mapValidationErrorToMessage('bio', errors) : '';
  }
}

/** Web profile-setup-session-type: two selectable cards, multi-select. */
@Component({
  selector: 'gk-setup-session-types',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout>
      <Label class="text-sm font-semibold text-gray-700" textWrap="true">
        <FormattedString>
          <Span text="Preferred Session Type"></Span>
          <Span text=" *" color="#EF4444"></Span>
        </FormattedString>
      </Label>
      <Label text="Select one or more" class="text-sm text-gray-600 mt-1 mb-3"></Label>
      <GridLayout columns="*, 12, *" rows="auto">
        @for (option of options(); track option.value; let i = $index) {
          <GridLayout
            [col]="i * 2"
            columns="auto, *, auto"
            rows="auto"
            class="type-card"
            [class.type-selected]="isSelected(option.value)"
            accessibilityRole="checkbox"
            [accessibilityLabel]="option.label"
            (tap)="toggle(option.value)"
          >
            <gk-icon col="0" [name]="option.icon" [color]="isSelected(option.value) ? '#F97316' : '#6B7280'" [size]="22"></gk-icon>
            <StackLayout col="1" class="ml-3">
              <Label [text]="option.label" class="font-semibold text-gray-900 text-sm"></Label>
              <Label [text]="option.description" class="text-xs text-gray-600" textWrap="true"></Label>
            </StackLayout>
            @if (isSelected(option.value)) {
              <gk-icon col="2" name="check-mark" color="#F97316" [size]="18"></gk-icon>
            }
          </GridLayout>
        }
      </GridLayout>
      @if (!value().length) {
        <Label text="Please select at least one session type" class="text-sm text-red-600 mt-2" textWrap="true"></Label>
      }
    </StackLayout>
  `,
  styles: [
    `
      .type-card {
        border-radius: 12;
        border-width: 2;
        border-color: #d1d5db;
        background-color: #ffffff;
        padding: 14;
      }
      .type-selected {
        border-color: #f97316;
        background-color: #fff7ed;
      }
    `,
  ],
})
export class SetupSessionTypesComponent {
  readonly value = input.required<MenteePreferredSessionType[]>();
  readonly changed = output<MenteePreferredSessionType[]>();

  /** Setup wording by default; Edit Profile uses "Video/Voice calls" / "Face-to-face meetings". */
  readonly onlineDescription = input('Virtual sessions');
  readonly inPersonDescription = input('Face-to-face');

  protected readonly options = computed(() => [
    { value: MenteePreferredSessionType.Online, label: 'Online', description: this.onlineDescription(), icon: 'user' },
    { value: MenteePreferredSessionType.InPerson, label: 'In-Person', description: this.inPersonDescription(), icon: 'map-pin' },
  ]);

  protected isSelected(value: MenteePreferredSessionType): boolean {
    return this.value().includes(value);
  }

  protected toggle(value: MenteePreferredSessionType): void {
    const current = this.value();
    this.changed.emit(current.includes(value) ? current.filter((v) => v !== value) : [...current, value]);
  }
}

/**
 * Web form-array-text-list: one input per item, add/remove, max items,
 * each item ≥2 characters (required or optional), "Suggested for you" chips.
 * Works on a plain string[]; the page owns validation of the whole list.
 */
@Component({
  selector: 'gk-setup-text-list',
  imports: [NativeScriptCommonModule, NativeScriptFormsModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout>
      <GridLayout columns="*, auto" rows="auto">
        <Label col="0" class="text-sm font-semibold text-gray-700" textWrap="true" verticalAlignment="center">
          <FormattedString>
            <Span [text]="label()"></Span>
            <Span [text]="required() ? ' *' : ''" color="#EF4444"></Span>
          </FormattedString>
        </Label>
        @if (items().length < max()) {
          <GridLayout col="1" columns="auto, auto" rows="auto" class="add-pill" [opacity]="canAdd() ? 1 : 0.5" (tap)="add()">
            <gk-icon col="0" name="plus" color="#EA580C" [size]="14"></gk-icon>
            <Label col="1" [text]="addButtonLabel()" class="add-text ml-1" verticalAlignment="center"></Label>
          </GridLayout>
        }
      </GridLayout>
      <Label [text]="description()" class="text-sm text-gray-600 mt-1 mb-3" textWrap="true"></Label>

      @for (item of items(); track $index; let i = $index; let last = $last) {
        <GridLayout columns="*, auto, auto" rows="auto" class="mb-2">
          <TextField
            col="0"
            class="row-input text-base text-gray-900"
            [class.row-error]="touched()[i] && !isValid(item)"
            [hint]="placeholder()"
            [text]="item"
            returnKeyType="next"
            (textChange)="update(i, $event.value)"
            (blur)="touch(i)"
            (returnPress)="last && add()"
          ></TextField>
          @if (last && items().length < max()) {
            <GridLayout col="1" width="40" height="40" class="ml-2" [opacity]="canAdd() ? 1 : 0.4" [accessibilityLabel]="'Add this ' + itemLabel()" (tap)="add()">
              <gk-icon name="plus" color="#EA580C" [size]="20"></gk-icon>
            </GridLayout>
          }
          @if (items().length > 1) {
            <GridLayout col="2" width="40" height="40" class="ml-1" [accessibilityLabel]="'Remove this ' + itemLabel()" (tap)="remove(i)">
              <gk-icon name="trash" color="#EF4444" [size]="20"></gk-icon>
            </GridLayout>
          }
        </GridLayout>
      }

      @if (visibleSuggestions().length) {
        <Label text="Suggested for you" class="text-sm font-semibold text-gray-700 mt-2 mb-2"></Label>
        <FlexboxLayout flexWrap="wrap">
          @for (suggestion of visibleSuggestions(); track suggestion) {
            <GridLayout columns="auto, auto" rows="auto" class="chip" (tap)="addSuggestion(suggestion)">
              <gk-icon col="0" name="plus" color="#EA580C" [size]="12"></gk-icon>
              <Label col="1" [text]="suggestion" class="chip-text ml-1" verticalAlignment="center"></Label>
            </GridLayout>
          }
        </FlexboxLayout>
      }

      <Label [text]="helperText()" class="text-sm text-gray-500 mt-3" textWrap="true"></Label>
    </StackLayout>
  `,
  styles: [
    `
      .add-pill {
        border-radius: 999;
        border-width: 1;
        border-color: #fed7aa;
        background-color: #fff7ed;
        padding: 6 12;
      }
      .add-text,
      .chip-text {
        color: #ea580c;
        font-size: 13;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .row-input {
        border-radius: 8;
        border-width: 2;
        border-color: #e5e7eb;
        padding: 10 14;
        background-color: #ffffff;
      }
      .row-error {
        border-color: #ef4444;
      }
      .chip {
        border-radius: 999;
        border-width: 1;
        border-color: #fed7aa;
        background-color: #fff7ed;
        padding: 6 12;
        margin: 0 8 8 0;
      }
      .chip:highlighted {
        background-color: #f97316;
      }
    `,
  ],
})
export class SetupTextListComponent {
  readonly items = input.required<string[]>();
  readonly label = input.required<string>();
  readonly description = input('');
  readonly addButtonLabel = input.required<string>();
  readonly itemLabel = input.required<string>();
  readonly placeholder = input('');
  readonly helperText = input('');
  readonly max = input(5);
  readonly required = input(true);
  readonly suggestions = input<readonly string[]>([]);
  readonly changed = output<string[]>();

  protected readonly touched = signal<boolean[]>([]);

  protected readonly visibleSuggestions = computed(() => {
    const chosen = new Set(this.items().map((item) => item.trim().toLowerCase()));
    return this.suggestions()
      .filter((s) => !chosen.has(s.toLowerCase()))
      .slice(0, 8);
  });

  /** Web: adding needs every row to have ≥2 characters and room left. */
  protected canAdd(): boolean {
    return this.items().length < this.max() && this.items().every((item) => item.trim().length >= 2);
  }

  protected isValid(item: string): boolean {
    const trimmed = item.trim();
    if (!trimmed) return !this.required();
    return trimmed.length >= 2;
  }

  protected update(index: number, value: string): void {
    const next = [...this.items()];
    if (next[index] === value) return;
    next[index] = value;
    this.changed.emit(next);
  }

  protected touch(index: number): void {
    const next = [...this.touched()];
    next[index] = true;
    this.touched.set(next);
  }

  protected add(): void {
    if (this.canAdd()) this.changed.emit([...this.items(), '']);
  }

  /** At least one row stays; removing the last one just clears it. */
  protected remove(index: number): void {
    const next = this.items().filter((_, i) => i !== index);
    this.touched.set(this.touched().filter((_, i) => i !== index));
    this.changed.emit(next.length ? next : ['']);
  }

  /** Fill an empty row first, else append (web suggestion chips). */
  protected addSuggestion(value: string): void {
    const next = [...this.items()];
    const empty = next.findIndex((item) => !item.trim());
    if (empty >= 0) next[empty] = value;
    else if (next.length < this.max()) next.push(value);
    else return;
    this.changed.emit(next);
  }
}
