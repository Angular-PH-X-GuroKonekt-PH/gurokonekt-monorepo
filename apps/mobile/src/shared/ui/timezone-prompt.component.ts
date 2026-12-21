import { Component, NO_ERRORS_SCHEMA, inject, signal } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { UserTimezoneService } from '../../core/profile/user-timezone.service';

/** Web timezone-mismatch dialog, shown over the signed-in shell. */
@Component({
  selector: 'gk-timezone-prompt',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    @if (timezone.shouldPrompt()) {
      <GridLayout class="backdrop" accessibilityRole="dialog">
        <StackLayout class="dialog" verticalAlignment="center">
          <Label text="TIMEZONE CHECK" class="eyebrow"></Label>
          <Label text="Your device timezone is different" class="title mt-2" textWrap="true"></Label>
          <Label class="body mt-3" textWrap="true">
            <FormattedString>
              <Span text="Your profile uses "></Span>
              <Span [text]="timezone.profileTimezone() || ''" fontWeight="700" color="#0F172A"></Span>
              <Span text=", while this device uses "></Span>
              <Span [text]="timezone.deviceTimezone()" fontWeight="700" color="#0F172A"></Span>
              <Span text=". Which timezone should we use to display your booking times?"></Span>
            </FormattedString>
          </Label>

          @if (error()) {
            <Label [text]="error()" class="error mt-3" textWrap="true"></Label>
          }

          <Button
            text="Keep profile timezone"
            class="button button-secondary mt-6"
            [isEnabled]="!saving()"
            (tap)="keepProfile()"
          ></Button>
          <Button
            text="Use device timezone"
            class="button button-primary mt-3"
            [isEnabled]="!saving()"
            (tap)="useDevice()"
          ></Button>
        </StackLayout>
      </GridLayout>
    }
  `,
  styles: [
    `
      .backdrop {
        background-color: rgba(2, 6, 23, 0.5);
        padding: 16;
      }
      .dialog {
        border-radius: 16;
        background-color: #ffffff;
        padding: 24;
      }
      .eyebrow {
        font-size: 12;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        letter-spacing: 0.16;
        color: #f97316;
      }
      .title {
        font-size: 20;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        color: #172554;
      }
      .body {
        font-size: 14;
        color: #475569;
      }
      .error {
        border-radius: 8;
        background-color: #fff1f2;
        color: #be123c;
        padding: 8 12;
        font-size: 14;
      }
      .button {
        border-radius: 8;
        min-height: 44;
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .button-primary {
        background-color: #f97316;
        color: #ffffff;
      }
      .button-secondary {
        background-color: #ffffff;
        border-width: 1;
        border-color: #e2e8f0;
        color: #334155;
      }
    `,
  ],
})
export class TimezonePromptComponent {
  protected readonly timezone = inject(UserTimezoneService);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected keepProfile(): void {
    this.error.set(null);
    this.timezone.dismiss();
  }

  protected async useDevice(): Promise<void> {
    this.error.set(null);
    this.saving.set(true);
    try {
      await this.timezone.useDeviceTimezone();
    } catch {
      this.error.set('Unable to update your timezone. Your profile timezone will continue to be used.');
    } finally {
      this.saving.set(false);
    }
  }
}
