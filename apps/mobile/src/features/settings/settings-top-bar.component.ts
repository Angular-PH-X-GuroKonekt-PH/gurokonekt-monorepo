import { Component, NO_ERRORS_SCHEMA, inject, input } from '@angular/core';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { IconComponent } from '../../shared/ui/icon.component';

/** Back chevron + title for screens pushed from the Profile tab. */
@Component({
  selector: 'gk-settings-top-bar',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout columns="auto, *" rows="auto" class="topbar bg-white">
      <GridLayout col="0" width="40" height="40" accessibilityLabel="Back" (tap)="router.back()">
        <gk-icon name="chevron-left" color="#374151" [size]="22"></gk-icon>
      </GridLayout>
      <Label col="1" [text]="title()" class="text-lg font-semibold text-gray-900 ml-1" verticalAlignment="center"></Label>
    </GridLayout>
  `,
  styles: [
    `
      .topbar {
        padding: 8 12;
        border-bottom-width: 1;
        border-bottom-color: #f3f4f6;
      }
    `,
  ],
})
export class SettingsTopBarComponent {
  protected readonly router = inject(RouterExtensions);
  readonly title = input.required<string>();
}
