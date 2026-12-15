import { Injectable, ViewContainerRef, inject } from '@angular/core';
import { ModalDialogService } from '@nativescript/angular';
import { SelectModalComponent, SelectModalContext } from './select-modal.component';

/** Opens the searchable select modal and resolves with the chosen value (null if cancelled). */
@Injectable({ providedIn: 'root' })
export class SelectPickerService {
  private readonly modal = inject(ModalDialogService);

  async pick(viewContainerRef: ViewContainerRef, context: SelectModalContext): Promise<string | null> {
    const result = await this.modal.showModal(SelectModalComponent, {
      viewContainerRef,
      context,
      // iPhone: page sheet; iPad: centred form sheet; Android: full screen.
      fullscreen: __ANDROID__,
      animated: true,
      ios: { presentationStyle: UIModalPresentationStyle.FormSheet },
    });
    return (result as string | null | undefined) ?? null;
  }
}
