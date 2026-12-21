import { Component, NO_ERRORS_SCHEMA, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ModalDialogParams, NativeScriptCommonModule, NativeScriptFormsModule } from '@nativescript/angular';
import { API_ENDPOINTS, ApiClient, ApiResponse, isApiError } from '../../core/api/api-client';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { IconComponent } from '../../shared/ui/icon.component';
import { TextFieldComponent } from '../../shared/ui/text-field.component';
import { ToastService } from '../../shared/ui/toast.service';

/**
 * Web Settings → "Deactivate Account" modal: checks the password and emails a
 * confirmation link. The link opens the website, where the account is deactivated.
 */
@Component({
  selector: 'gk-deactivate-modal',
  imports: [NativeScriptCommonModule, NativeScriptFormsModule, ReactiveFormsModule, IconComponent, TextFieldComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="bg-white p-6">
      <GridLayout columns="*, auto" rows="auto">
        <Label col="0" text="Deactivate your account" class="text-xl font-bold text-gray-900" textWrap="true"></Label>
        <GridLayout col="1" width="36" height="36" accessibilityLabel="Close modal" [isEnabled]="!sending()" (tap)="close()">
          <gk-icon name="close" color="#6B7280" [size]="14"></gk-icon>
        </GridLayout>
      </GridLayout>
      <Label
        text="Enter your current password. We will send a confirmation link to your email before your account is deactivated."
        class="mt-2 text-sm text-gray-600"
        textWrap="true"
      ></Label>

      <StackLayout class="mt-5">
        <gk-text-field
          [control]="password"
          fieldName="currentPassword"
          label="Current password"
          placeholder="Enter your current password"
          [secure]="true"
          autocapitalization="none"
          returnKeyType="go"
          [marginBottom]="0"
          (submitted)="send()"
        ></gk-text-field>
      </StackLayout>

      <GridLayout columns="*, 12, *" rows="auto" class="mt-6">
        <Button col="0" text="Cancel" class="modal-button modal-secondary" [isEnabled]="!sending()" (tap)="close()"></Button>
        <Button
          col="2"
          [text]="sending() ? 'Sending...' : 'Send confirmation link'"
          class="modal-button modal-danger"
          [isEnabled]="!sending()"
          (tap)="send()"
        ></Button>
      </GridLayout>
    </StackLayout>
  `,
  styles: [
    `
      .modal-button {
        border-radius: 8;
        min-height: 48;
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .modal-secondary {
        background-color: #e5e7eb;
        color: #374151;
      }
      .modal-danger {
        background-color: #dc2626;
        color: #ffffff;
      }
    `,
  ],
})
export class DeactivateModalComponent {
  private readonly params = inject(ModalDialogParams);
  private readonly api = inject(ApiClient);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly toast = inject(ToastService);

  protected readonly password = new FormControl('', { nonNullable: true });
  protected readonly sending = signal(false);

  protected close(): void {
    if (!this.sending()) this.params.closeCallback(false);
  }

  protected async send(): Promise<void> {
    if (this.sending()) return;
    const password = this.password.value;
    if (!password.trim()) {
      this.toast.error('Enter your current password to continue.', 'Password required');
      return;
    }
    const userId = this.sessionStore.session()?.user.id;
    if (!userId) return;

    this.sending.set(true);
    try {
      const result = await this.api.postJson<ApiResponse<unknown>>(
        API_ENDPOINTS.user.deactivateInitiate(userId),
        { password },
        { auth: true },
      );
      this.toast.success(result.message || 'A deactivation link has been sent to your email.', 'Check your email');
      this.sending.set(false);
      this.params.closeCallback(true);
    } catch (error) {
      const message =
        isApiError(error) && error.serverMessage
          ? error.serverMessage.split('\n')[0]
          : 'Unable to send the deactivation link. Please try again.';
      this.toast.error(message, 'Unable to deactivate account');
      this.sending.set(false);
    }
  }
}
