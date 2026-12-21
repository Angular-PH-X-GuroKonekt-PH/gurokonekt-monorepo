import { Component, NO_ERRORS_SCHEMA, inject } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import { IconComponent } from '../../shared/ui/icon.component';

export interface DeleteConfirmContext {
  title: string;
  body: string;
}

/** Web delete-availability-modal: info icon, title, body, "Yes, delete" / "No, Cancel". Resolves true to delete. */
@Component({
  selector: 'gk-delete-confirm-sheet',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="bg-white p-6">
      <GridLayout width="48" height="48" class="icon-circle" horizontalAlignment="center">
        <gk-icon name="alert-info" color="#6B7280" [size]="24"></gk-icon>
      </GridLayout>
      <Label [text]="context.title" class="mt-4 text-lg font-bold text-gray-900 text-center" textWrap="true"></Label>
      <Label [text]="context.body" class="mt-2 text-sm text-gray-600 text-center" textWrap="true"></Label>
      <Button text="Yes, delete" class="action action-danger mt-6" (tap)="close(true)"></Button>
      <Button text="No, Cancel" class="action action-cancel mt-3" (tap)="close(false)"></Button>
    </StackLayout>
  `,
  styles: [
    `
      .icon-circle {
        border-radius: 24;
        background-color: #f3f4f6;
      }
      .action {
        border-radius: 8;
        min-height: 48;
        font-size: 15;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .action-danger {
        background-color: #dc2626;
        color: #ffffff;
      }
      .action-cancel {
        background-color: #ffffff;
        border-width: 1;
        border-color: #d1d5db;
        color: #374151;
      }
    `,
  ],
})
export class DeleteConfirmSheetComponent {
  private readonly params = inject(ModalDialogParams);
  protected readonly context = this.params.context as DeleteConfirmContext;

  protected close(confirmed: boolean): void {
    this.params.closeCallback(confirmed);
  }
}
