import { Component, NO_ERRORS_SCHEMA, input, output } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';

/**
 * Sticky footer for the registration stepper: Previous / "Change role",
 * "Step X of N" and Next / Submit (green on the last step, as on web).
 */
@Component({
  selector: 'gk-step-nav',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout columns="auto, *, auto" class="py-3">
      <Button
        col="0"
        [text]="current() > 1 ? '‹  Previous' : '‹  Change role'"
        class="btn-secondary"
        [isEnabled]="!loading()"
        (tap)="current() > 1 ? previous.emit() : backToRole.emit()"
      ></Button>

      <Label
        col="1"
        [text]="'Step ' + current() + ' of ' + total()"
        class="text-xs text-gray-500 text-center"
        verticalAlignment="center"
        textWrap="true"
      ></Label>

      @if (current() < total()) {
        <Button
          col="2"
          text="Next  ›"
          class="btn-step-next"
          [isEnabled]="canProceed()"
          (tap)="next.emit()"
        ></Button>
      } @else {
        <GridLayout col="2">
          <Button
            [text]="loading() ? submitLoadingLabel() : '✓  ' + submitLabel()"
            class="btn-submit"
            [isEnabled]="!submitDisabled() && !loading()"
            (tap)="submit.emit()"
          ></Button>
        </GridLayout>
      }
    </GridLayout>
  `,
})
export class StepNavComponent {
  readonly current = input.required<number>();
  readonly total = input.required<number>();
  readonly canProceed = input(false);
  readonly loading = input(false);
  readonly submitDisabled = input(false);
  readonly submitLabel = input('Submit');
  readonly submitLoadingLabel = input('Submitting...');

  readonly previous = output<void>();
  readonly next = output<void>();
  readonly submit = output<void>();
  readonly backToRole = output<void>();
}
