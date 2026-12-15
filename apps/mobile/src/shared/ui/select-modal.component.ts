import { Component, NO_ERRORS_SCHEMA, computed, inject, signal } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import { ItemEventData, SearchBar } from '@nativescript/core';

export interface SelectOption {
  value: string;
  label: string;
  /** Secondary text, e.g. a dial code. */
  detail?: string;
  /** Leading glyph, e.g. a flag emoji. */
  leading?: string;
}

export interface SelectModalContext {
  title: string;
  options: SelectOption[];
  selected?: string | null;
  searchHint?: string;
}

/**
 * Searchable list shown in a modal (sheet on iPhone, form sheet on iPad,
 * full screen on Android). Replaces the web <select>/dropdown menus.
 */
@Component({
  selector: 'gk-select-modal',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, auto, *" class="bg-white">
      <GridLayout row="0" columns="*, auto" class="px-4 pt-4 pb-2 border-b border-gray-100">
        <Label col="0" [text]="context.title" class="text-lg font-semibold text-gray-900" verticalAlignment="center"></Label>
        <Label
          col="1"
          text="Cancel"
          class="text-base font-semibold text-orange-600 py-2 pl-4"
          accessibilityLabel="Cancel"
          (tap)="close(null)"
        ></Label>
      </GridLayout>

      <SearchBar
        row="1"
        [hint]="context.searchHint || 'Search'"
        textFieldBackgroundColor="#F9FAFB"
        class="mx-2"
        (textChange)="onSearch($event)"
        (clear)="query.set('')"
        (submit)="dismissKeyboard($event)"
      ></SearchBar>

      <ListView row="2" [items]="filtered()" (itemTap)="onItemTap($event)" separatorColor="#F3F4F6">
        <ng-template let-item="item">
          <GridLayout
            columns="auto, *, auto"
            class="px-4 py-3"
            [class.bg-orange-50]="item.value === context.selected"
          >
            <Label col="0" [text]="item.leading || ''" class="text-xl mr-3" [visibility]="item.leading ? 'visible' : 'collapse'"></Label>
            <StackLayout col="1" verticalAlignment="center">
              <Label [text]="item.label" class="text-base font-medium text-gray-900" textWrap="true"></Label>
              <Label [text]="item.detail || ''" class="text-xs text-gray-500" [visibility]="item.detail ? 'visible' : 'collapse'"></Label>
            </StackLayout>
            <Label
              col="2"
              text="✓"
              class="text-base font-bold text-orange-500 ml-2"
              verticalAlignment="center"
              [visibility]="item.value === context.selected ? 'visible' : 'collapse'"
            ></Label>
          </GridLayout>
        </ng-template>
      </ListView>
    </GridLayout>
  `,
})
export class SelectModalComponent {
  private readonly params = inject(ModalDialogParams);
  protected readonly context = this.params.context as SelectModalContext;
  protected readonly query = signal('');

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.context.options;
    return this.context.options.filter(
      (option) =>
        option.label.toLowerCase().includes(q) ||
        option.value.toLowerCase().includes(q) ||
        (option.detail ?? '').toLowerCase().includes(q),
    );
  });

  protected onSearch(event: { value?: string; object?: SearchBar }): void {
    this.query.set(event.value ?? event.object?.text ?? '');
  }

  protected dismissKeyboard(event: { object: SearchBar }): void {
    event.object.dismissSoftInput();
  }

  protected onItemTap(event: ItemEventData): void {
    const option = this.filtered()[event.index];
    if (option) this.close(option.value);
  }

  protected close(value: string | null): void {
    this.params.closeCallback(value);
  }
}
