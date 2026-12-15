import { Component, NO_ERRORS_SCHEMA, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NativeScriptCommonModule, NativeScriptFormsModule } from '@nativescript/angular';
import { mapValidationErrorToMessage } from '@gurokonekt/utils';

export type KeyboardKind = 'datetime' | 'phone' | 'number' | 'url' | 'email' | 'integer';

/**
 * Labelled text input styled like the web's .form-control-input
 * (design.md §4.2). Errors use the shared web messages and show once the
 * field has been touched.
 */
@Component({
  selector: 'gk-text-field',
  imports: [NativeScriptCommonModule, NativeScriptFormsModule, ReactiveFormsModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="mb-5" [width]="width()">
      <Label class="text-sm font-semibold text-gray-700 mb-2" textWrap="true">
        <FormattedString>
          <Span [text]="label()"></Span>
          <Span [text]="required() ? ' *' : ''" color="#F97316"></Span>
        </FormattedString>
      </Label>

      <GridLayout columns="*, auto">
        <TextField
          col="0"
          colSpan="2"
          class="input"
          [class.input-focused]="focused()"
          [class.input-error]="showError()"
          [class.input-disabled]="control().disabled"
          [formControl]="control()"
          [hint]="placeholder()"
          [secure]="secure() && !revealed()"
          [keyboardType]="keyboardType()"
          [autocapitalizationType]="autocapitalization()"
          autocorrect="false"
          [returnKeyType]="returnKeyType()"
          [maxLength]="maxLength()"
          [paddingRight]="secure() ? 72 : 16"
          [accessibilityLabel]="label()"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
        ></TextField>
        @if (secure()) {
          <Label
            col="1"
            [text]="revealed() ? 'Hide' : 'Show'"
            class="text-sm font-semibold text-gray-500 px-4"
            verticalAlignment="center"
            [accessibilityLabel]="revealed() ? 'Hide ' + label() : 'Show ' + label()"
            (tap)="revealed.set(!revealed())"
          ></Label>
        }
      </GridLayout>

      @if (showError()) {
        <Label [text]="errorMessage()" class="text-sm text-red-600 mt-1" textWrap="true"></Label>
      } @else if (hint()) {
        <Label [text]="hint()" class="text-xs text-gray-600 mt-1" textWrap="true"></Label>
      }
    </StackLayout>
  `,
})
export class TextFieldComponent {
  readonly control = input.required<FormControl>();
  /** Form control name; selects the error wording (e.g. "First name is required"). */
  readonly fieldName = input.required<string>();
  readonly label = input.required<string>();
  /** Applied to the field's root view (host elements don't take layout props in NativeScript). */
  readonly width = input<number | string>('100%');
  readonly placeholder = input('');
  readonly required = input(false);
  readonly hint = input('');
  readonly secure = input(false);
  readonly keyboardType = input<KeyboardKind | undefined>(undefined);
  readonly autocapitalization = input<'none' | 'words' | 'sentences' | 'allcharacters'>('sentences');
  readonly returnKeyType = input<'done' | 'next' | 'go' | 'search' | 'send'>('next');
  readonly maxLength = input<number | undefined>(undefined);
  /** Error shown regardless of the control's own state (e.g. a form-level mismatch). */
  readonly externalError = input<string | null>(null);

  protected readonly focused = signal(false);
  protected readonly revealed = signal(false);

  protected onBlur(): void {
    this.focused.set(false);
    this.control().markAsTouched();
  }

  protected showError(): boolean {
    const control = this.control();
    if (this.externalError()) return true;
    return control.enabled && control.touched && control.invalid;
  }

  protected errorMessage(): string {
    const external = this.externalError();
    if (external) return external;
    const errors = this.control().errors;
    return errors ? mapValidationErrorToMessage(this.fieldName(), errors) : '';
  }
}
