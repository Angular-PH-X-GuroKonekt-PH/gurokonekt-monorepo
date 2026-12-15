import { Component, NO_ERRORS_SCHEMA, ViewContainerRef, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NativeScriptCommonModule, NativeScriptFormsModule } from '@nativescript/angular';
import {
  COUNTRIES,
  getPhoneErrorMessage,
  getPhoneFormatPlaceholder,
  getSelectedPhoneCountry,
} from '@gurokonekt/utils';
import { SelectOption } from './select-modal.component';
import { SelectPickerService } from './select-picker.service';

const PHONE_COUNTRY_OPTIONS: SelectOption[] = COUNTRIES.map((country) => ({
  value: country.value,
  label: country.label,
  detail: country.phoneCode,
  leading: country.flag,
}));

/**
 * Phone number with a flag/dial-code picker, like the web registration phone
 * field. As on web, the picker only changes the flag and placeholder; the
 * country used for E.164 formatting is the form's country field.
 */
@Component({
  selector: 'gk-phone-field',
  imports: [NativeScriptCommonModule, NativeScriptFormsModule, ReactiveFormsModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="mb-5">
      <Label class="text-sm font-semibold text-gray-700 mb-2">
        <FormattedString>
          <Span text="Phone Number"></Span>
          <Span text=" *" color="#F97316"></Span>
        </FormattedString>
      </Label>

      <GridLayout
        columns="auto, *"
        class="phone-group rounded-xl border-2 bg-white"
        [class.border-gray-200]="!focused() && !showError()"
        [class.border-orange-500]="focused() && !showError()"
        [class.border-red-600]="showError()"
      >
        <StackLayout
          col="0"
          orientation="horizontal"
          class="bg-gray-50 px-3 phone-country"
          [accessibilityLabel]="'Select country code, currently ' + selected().label"
          accessibilityRole="button"
          (tap)="pickCountry()"
        >
          <Label [text]="selected().flag" class="text-xl" verticalAlignment="center"></Label>
          <Label [text]="selected().phoneCode" class="text-sm font-medium text-gray-700 ml-2" verticalAlignment="center"></Label>
          <Label text="⌄" class="text-base text-gray-400 ml-1" verticalAlignment="center"></Label>
        </StackLayout>
        <TextField
          col="1"
          class="phone-input text-base text-gray-900 px-3"
          [formControl]="control()"
          [hint]="placeholder()"
          keyboardType="phone"
          autocorrect="false"
          returnKeyType="next"
          accessibilityLabel="Phone Number"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
        ></TextField>
      </GridLayout>

      @if (showError()) {
        <Label [text]="errorMessage()" class="text-sm text-red-600 mt-1" textWrap="true"></Label>
      }
    </StackLayout>
  `,
  styles: [
    `
      .phone-country {
        border-right-width: 2;
        border-right-color: #e5e7eb;
        border-top-left-radius: 10;
        border-bottom-left-radius: 10;
      }
      .phone-input {
        border-width: 0;
        background-color: transparent;
        padding-top: 12;
        padding-bottom: 12;
        placeholder-color: #d1d5db;
      }
    `,
  ],
})
export class PhoneFieldComponent {
  private readonly picker = inject(SelectPickerService);
  private readonly viewContainerRef = inject(ViewContainerRef);

  readonly control = input.required<FormControl>();

  protected readonly selectedCountry = signal('PH');
  protected readonly selected = computed(() => getSelectedPhoneCountry(this.selectedCountry()));
  protected readonly placeholder = computed(() => getPhoneFormatPlaceholder(this.selectedCountry()));
  protected readonly focused = signal(false);

  protected async pickCountry(): Promise<void> {
    const value = await this.picker.pick(this.viewContainerRef, {
      title: 'Country code',
      options: PHONE_COUNTRY_OPTIONS,
      selected: this.selectedCountry(),
      searchHint: 'Search country or code',
    });
    if (value) this.selectedCountry.set(value);
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.control().markAsTouched();
  }

  protected showError(): boolean {
    const control = this.control();
    return control.touched && control.invalid;
  }

  protected errorMessage(): string {
    return getPhoneErrorMessage(this.control().errors);
  }
}
