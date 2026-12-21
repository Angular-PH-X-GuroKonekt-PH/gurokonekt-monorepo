import { Component, NO_ERRORS_SCHEMA, input, output } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';

/** Web profile-setup-shell header: logo, wordmark, title and subtitle. */
@Component({
  selector: 'gk-setup-header',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout>
      <Image src="~/assets/logos/logo-light.png" width="64" height="64" stretch="aspectFit" horizontalAlignment="center"></Image>
      <Label horizontalAlignment="center" class="font-bold text-3xl mt-3">
        <FormattedString>
          <Span text="Guro" color="#1E3A8A"></Span>
          <Span text="Konekt" color="#F97316"></Span>
        </FormattedString>
      </Label>
      <Label
        [text]="title()"
        class="font-bold text-brand text-center mt-4"
        [class.text-3xl]="!tablet()"
        [class.text-4xl]="tablet()"
        textWrap="true"
      ></Label>
      <Label [text]="subtitle()" class="text-base text-gray-700 text-center mt-2" textWrap="true"></Label>
    </StackLayout>
  `,
})
export class SetupHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
  readonly tablet = input(false);
}

/** Web step heading inside the card: h2 text-2xl bold + gray subtitle, centered. */
@Component({
  selector: 'gk-setup-step-heading',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="mb-8">
      <Label [text]="title()" class="text-2xl font-bold text-gray-900 text-center" textWrap="true"></Label>
      <Label [text]="subtitle()" class="text-gray-600 text-center mt-2" textWrap="true"></Label>
    </StackLayout>
  `,
})
export class SetupStepHeadingComponent {
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
}

/**
 * Web profile-setup-step-nav: "Back" from step 2, "Continue" before the last
 * step, "Save Profile" ("Saving...") on it. All rounded-lg, 50% when disabled.
 */
@Component({
  selector: 'gk-setup-step-nav',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout columns="auto, *, auto" rows="auto">
      @if (current() > 1) {
        <Button col="0" text="Back" class="nav-button nav-back" [isEnabled]="!loading()" (tap)="back.emit()"></Button>
      }
      @if (current() < total()) {
        <Button col="2" text="Continue" class="nav-button nav-primary" [isEnabled]="canProceed() && !loading()" (tap)="next.emit()"></Button>
      } @else {
        <GridLayout col="2" columns="auto, auto" rows="auto" class="nav-button nav-primary" [opacity]="canProceed() && !loading() ? 1 : 0.5" (tap)="onSave()">
          @if (loading()) {
            <ActivityIndicator col="0" busy="true" color="#ffffff" width="16" height="16" class="mr-2"></ActivityIndicator>
          }
          <Label col="1" [text]="loading() ? 'Saving...' : 'Save Profile'" class="nav-text" verticalAlignment="center"></Label>
        </GridLayout>
      }
    </GridLayout>
  `,
  styles: [
    `
      .nav-button {
        border-radius: 8;
        padding: 12 32;
        min-height: 48;
        font-size: 16;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .nav-back {
        background-color: #e5e7eb;
        color: #374151;
      }
      .nav-primary {
        background-color: #f97316;
        color: #ffffff;
      }
      .nav-primary[isEnabled='false'] {
        opacity: 0.5;
      }
      .nav-text {
        color: #ffffff;
        font-size: 16;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
    `,
  ],
})
export class SetupStepNavComponent {
  readonly current = input.required<number>();
  readonly total = input.required<number>();
  readonly canProceed = input(false);
  readonly loading = input(false);
  readonly back = output<void>();
  readonly next = output<void>();
  readonly save = output<void>();

  protected onSave(): void {
    if (this.canProceed() && !this.loading()) this.save.emit();
  }
}
