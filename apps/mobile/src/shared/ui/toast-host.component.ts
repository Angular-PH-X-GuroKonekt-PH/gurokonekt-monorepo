import { Component, NO_ERRORS_SCHEMA, inject } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { ToastKind, ToastService } from './toast.service';

const STYLES: Record<ToastKind, { container: string; title: string; icon: string; glyph: string }> = {
  success: { container: 'bg-green-50 border-green-200', title: 'text-green-700', icon: 'text-green-600', glyph: '✓' },
  error: { container: 'bg-red-50 border-red-200', title: 'text-red-700', icon: 'text-red-600', glyph: '!' },
  warning: { container: 'bg-yellow-50 border-yellow-200', title: 'text-yellow-700', icon: 'text-yellow-600', glyph: '!' },
  info: { container: 'bg-blue-50 border-blue-200', title: 'text-blue-700', icon: 'text-blue-600', glyph: 'i' },
};

/** Top-of-screen toasts (design.md §4.5). Placed once, above the router outlet. */
@Component({
  selector: 'gk-toast-host',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout verticalAlignment="top" class="px-4 pt-2" isPassThroughParentEnabled="true">
      @for (toast of toasts.toasts(); track toast.id) {
        <GridLayout
          columns="auto, *"
          rows="auto"
          class="rounded-xl border-2 p-4 mb-2 toast"
          [ngClass]="styles[toast.kind].container"
          (tap)="toasts.dismiss(toast.id)"
          [accessibilityLabel]="(toast.title ? toast.title + '. ' : '') + toast.message"
        >
          <Label
            col="0"
            [text]="styles[toast.kind].glyph"
            class="font-bold text-base mr-3"
            [ngClass]="styles[toast.kind].icon"
            verticalAlignment="top"
          ></Label>
          <StackLayout col="1">
            @if (toast.title) {
              <Label [text]="toast.title" class="font-semibold text-sm" [ngClass]="styles[toast.kind].title" textWrap="true"></Label>
            }
            <Label [text]="toast.message" class="text-sm text-gray-700" textWrap="true"></Label>
          </StackLayout>
        </GridLayout>
      }
    </StackLayout>
  `,
  styles: [
    `
      .toast {
        box-shadow: 0 6 16 rgba(0, 0, 0, 0.1);
      }
    `,
  ],
})
export class ToastHostComponent {
  protected readonly toasts = inject(ToastService);
  protected readonly styles = STYLES;
}
