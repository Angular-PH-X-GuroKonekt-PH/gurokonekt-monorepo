import { Component, NO_ERRORS_SCHEMA, computed, input, output } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';

/**
 * Step indicator like the web registration stepper: green check for done,
 * orange ring for current, grey for upcoming. On phones only the current
 * step's title is shown; tablets show every title and description (web md+).
 */
@Component({
  selector: 'gk-stepper',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <!-- No bottom margin: the pinned header container owns the spacing below. -->
    <StackLayout>
      <GridLayout [columns]="columns()" class="stepper">
        @for (title of titles(); track $index; let i = $index) {
          <!-- connector line before every step except the first -->
          @if (i > 0) {
            <StackLayout
              [col]="i * 2 - 1"
              height="2"
              verticalAlignment="top"
              [marginTop]="circleSize() / 2"
              [class.bg-green-500]="i + 1 <= current()"
              [class.bg-gray-200]="i + 1 > current()"
            ></StackLayout>
          }
          <StackLayout [col]="i * 2" horizontalAlignment="center" (tap)="select(i + 1)">
            <GridLayout
              [width]="circleSize()"
              [height]="circleSize()"
              class="rounded-full border-2"
              horizontalAlignment="center"
              [ngClass]="circleClass(i + 1)"
              [accessibilityLabel]="'Step ' + (i + 1) + ': ' + title + (i + 1 < current() ? ', completed' : i + 1 === current() ? ', current' : '')"
            >
              <Label
                [text]="i + 1 < current() ? '✓' : '' + (i + 1)"
                class="font-bold text-center"
                [class.text-sm]="!tablet()"
                [class.text-base]="tablet()"
                [ngClass]="labelClass(i + 1)"
                horizontalAlignment="center"
                verticalAlignment="center"
              ></Label>
            </GridLayout>
            @if (tablet()) {
              <Label
                [text]="title"
                class="text-sm font-semibold text-center mt-2"
                [class.text-gray-900]="i + 1 === current()"
                [class.text-gray-500]="i + 1 !== current()"
                textWrap="true"
                [width]="96"
              ></Label>
              <Label
                [text]="descriptions()[i] || ''"
                class="text-xs text-gray-500 text-center mt-1"
                textWrap="true"
                [width]="96"
              ></Label>
            }
          </StackLayout>
        }
      </GridLayout>

      @if (!tablet()) {
        <Label class="text-center mt-3" textWrap="true">
          <FormattedString>
            <Span [text]="titles()[current() - 1]" class="text-sm font-semibold text-gray-900"></Span>
            <Span [text]="descriptions()[current() - 1] ? '  ·  ' + descriptions()[current() - 1] : ''" class="text-xs text-gray-500"></Span>
          </FormattedString>
        </Label>
      }
    </StackLayout>
  `,
})
export class StepperComponent {
  readonly titles = input.required<string[]>();
  readonly descriptions = input<string[]>([]);
  readonly current = input.required<number>();
  readonly tablet = input(false);
  readonly stepSelected = output<number>();

  protected readonly circleSize = computed(() => (this.tablet() ? 56 : 36));

  /** "auto, *, auto, *, auto": circles with flexible connector lines between them. */
  protected readonly columns = computed(() =>
    this.titles()
      .map(() => 'auto')
      .join(', *, '),
  );

  protected circleClass(step: number): string {
    const current = this.current();
    if (step < current) return 'border-green-500 bg-green-50';
    if (step === current) return 'border-orange-500 bg-orange-50 current-step';
    return 'border-gray-200 bg-white';
  }

  protected labelClass(step: number): string {
    const current = this.current();
    if (step < current) return 'text-green-600';
    if (step === current) return 'text-orange-600';
    return 'text-gray-400';
  }

  /** Only the current or earlier steps can be revisited (same rule as web). */
  protected select(step: number): void {
    if (step <= this.current()) this.stepSelected.emit(step);
  }
}
