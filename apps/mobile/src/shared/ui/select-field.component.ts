import { Component, NO_ERRORS_SCHEMA, ViewContainerRef, inject, input } from '@angular/core';
import { FormControl } from '@angular/forms';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { mapValidationErrorToMessage } from '@gurokonekt/utils';
import { SelectOption } from './select-modal.component';
import { SelectPickerService } from './select-picker.service';

/**
 * Read-only field that opens a searchable list (design.md §4.2 "Select").
 * Replaces the web <select> for country, timezone and language.
 */
@Component({
  selector: 'gk-select-field',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="mb-5" [width]="width()">
      <Label class="text-sm font-semibold text-gray-700 mb-2" textWrap="true">
        <FormattedString>
          <Span [text]="label()"></Span>
          <Span [text]="required() ? ' *' : ''" color="#F97316"></Span>
        </FormattedString>
      </Label>

      <GridLayout
        columns="*, auto"
        class="input"
        [class.input-error]="showError()"
        [accessibilityLabel]="label() + ', ' + (selectedLabel() || placeholder())"
        accessibilityRole="button"
        (tap)="open()"
      >
        <Label
          col="0"
          [text]="selectedLabel() || placeholder()"
          class="text-base"
          [class.text-gray-900]="!!selectedLabel()"
          [class.text-gray-300]="!selectedLabel()"
          textWrap="false"
        ></Label>
        <Label col="1" text="⌄" class="text-lg text-gray-400 ml-2" verticalAlignment="center"></Label>
      </GridLayout>

      @if (showError()) {
        <Label [text]="errorMessage()" class="text-sm text-red-600 mt-1" textWrap="true"></Label>
      } @else if (hint()) {
        <Label [text]="hint()" class="text-xs text-gray-600 mt-1" textWrap="true"></Label>
      }
    </StackLayout>
  `,
})
export class SelectFieldComponent {
  private readonly picker = inject(SelectPickerService);
  private readonly viewContainerRef = inject(ViewContainerRef);

  readonly control = input.required<FormControl>();
  readonly fieldName = input.required<string>();
  readonly label = input.required<string>();
  /** Applied to the field's root view (host elements don't take layout props in NativeScript). */
  readonly width = input<number | string>('100%');
  readonly options = input.required<SelectOption[]>();
  readonly placeholder = input('Select');
  readonly modalTitle = input<string | null>(null);
  readonly required = input(false);
  readonly hint = input('');

  /** Re-evaluated on change detection, so it follows patchValue/setValue too. */
  protected selectedLabel(): string {
    const value = this.control().value;
    return this.options().find((option) => option.value === value)?.label ?? '';
  }

  protected async open(): Promise<void> {
    const control = this.control();
    const value = await this.picker.pick(this.viewContainerRef, {
      title: this.modalTitle() ?? this.label(),
      options: this.options(),
      selected: control.value,
      searchHint: `Search ${this.label().toLowerCase()}`,
    });
    control.markAsTouched();
    if (value !== null && value !== control.value) {
      control.setValue(value);
      control.markAsDirty();
    }
  }

  protected showError(): boolean {
    const control = this.control();
    return control.touched && control.invalid;
  }

  protected errorMessage(): string {
    const errors = this.control().errors;
    return errors ? mapValidationErrorToMessage(this.fieldName(), errors) : '';
  }
}
