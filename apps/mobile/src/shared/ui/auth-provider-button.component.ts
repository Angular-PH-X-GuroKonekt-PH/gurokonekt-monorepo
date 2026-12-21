import { Component, NO_ERRORS_SCHEMA, input, output } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';

export type AuthProvider = 'google' | 'passkey';

const ICONS: Record<AuthProvider, string> = {
  google: '~/assets/icons/google-g.png',
  passkey: '~/assets/icons/passkey.png',
};

/**
 * Outline pill used for every "continue with" option, mirroring the web
 * .auth-provider-button: 18px icon pinned left, label centered, 60% opacity when disabled.
 */
@Component({
  selector: 'gk-auth-provider-button',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <!-- rows is explicit: a default "*" row stretches inside a StackLayout -->
    <GridLayout
      columns="auto, *, auto"
      rows="44"
      class="provider-button"
      [width]="width()"
      horizontalAlignment="center"
      [opacity]="disabled() && !loading() ? 0.6 : 1"
      accessibilityRole="button"
      [accessibilityLabel]="text()"
      (tap)="onTap()"
    >
      @if (loading()) {
        <ActivityIndicator col="0" busy="true" width="18" height="18" color="#F97316" verticalAlignment="center"></ActivityIndicator>
      } @else {
        <Image col="0" [src]="icon()" width="18" height="18" stretch="aspectFit" verticalAlignment="center"></Image>
      }
      <Label
        col="0"
        colSpan="3"
        [text]="loading() ? loadingText() : text()"
        class="provider-text text-center"
        verticalAlignment="center"
      ></Label>
    </GridLayout>
  `,
  styles: [
    `
      .provider-button {
        border-radius: 999;
        border-width: 1;
        border-color: #dadce0;
        background-color: #ffffff;
        padding: 0 12;
      }
      .provider-button:highlighted {
        border-color: #d2e3fc;
        background-color: #f8faff;
      }
      .provider-text {
        font-size: 14;
        font-family: 'Inter-Medium', 'Inter';
        font-weight: 500;
        color: #3c4043;
        letter-spacing: 0.02;
      }
    `,
  ],
})
export class AuthProviderButtonComponent {
  readonly provider = input.required<AuthProvider>();
  readonly text = input.required<string>();
  readonly loadingText = input('');
  readonly loading = input(false);
  readonly disabled = input(false);
  /** Web caps the button at 400px; phones use the full width. */
  readonly width = input<number | string>('100%');
  readonly pressed = output<void>();

  protected icon(): string {
    return ICONS[this.provider()];
  }

  protected onTap(): void {
    if (!this.disabled() && !this.loading()) this.pressed.emit();
  }
}
