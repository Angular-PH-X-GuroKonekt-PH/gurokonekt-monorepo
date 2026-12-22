import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormArray, FormBuilder, FormControl, Validators } from '@angular/forms';
import { IconComponent } from '../icon/icon.component';

export function createFormArrayTextControl(
  fb: FormBuilder,
  minLength = 2,
  required = true
): FormControl<string> {
  return fb.control('', {
    nonNullable: true,
    validators: required
      ? [Validators.required, Validators.minLength(minLength)]
      : [Validators.minLength(minLength)],
  });
}

@Component({
  selector: 'app-form-array-text-list',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './form-array-text-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class FormArrayTextListComponent {
  private readonly fb = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);

  formArray = input.required<FormArray>();
  listId = input.required<string>();
  label = input.required<string>();
  description = input.required<string>();
  itemSingularLabel = input.required<string>();
  placeholder = input<string>('');
  maxItems = input.required<number>();
  minLength = input<number>(2);
  required = input<boolean>(true);
  /** Optional recommendations for typeahead and chips. */
  suggestions = input<readonly string[]>([]);

  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');

  protected readonly text = signal('');
  private readonly editing = signal(false);
  private readonly filterQuery = signal('');
  protected readonly highlightedIndex = signal(-1);
  /** Bumped when values change via chips or suggestions so available lists refresh. */
  private readonly selectionVersion = signal(0);

  protected readonly filteredSuggestions = computed(() => {
    this.selectionVersion();
    const query = this.filterQuery().trim().toLowerCase();
    return this.availableSuggestions()
      .filter((suggestion) => !query || suggestion.toLowerCase().includes(query))
      .slice(0, 8);
  });

  protected readonly chipSuggestions = computed(() => {
    this.selectionVersion();
    return this.availableSuggestions().slice(0, 8);
  });

  protected readonly canSuggestMore = computed(() => {
    this.selectionVersion();
    return this.filledCount() < this.maxItems();
  });

  protected readonly helperText = computed(() => {
    const label = this.itemSingularLabel().trim();
    const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
    const instruction = `Press Enter to add ${article} ${label}`;
    return this.suggestions().length
      ? `${instruction}, or choose from the options below.`
      : `${instruction}.`;
  });

  protected readonly showDropdown = computed(() => {
    if (!this.editing() || !this.suggestions().length || !this.filteredSuggestions().length) {
      return false;
    }

    const token = this.filterQuery().trim().toLowerCase();
    if (!token) {
      return true;
    }

    // The token being typed is already stored on the form, so match it
    // against the suggestion list instead of the current values.
    return !this.suggestions().some((suggestion) => suggestion.toLowerCase() === token);
  });

  constructor() {
    effect((onCleanup) => {
      const array = this.formArray();
      const refresh = () => {
        if (!this.editing()) {
          this.text.set(this.joinedValues());
        }
        this.changeDetector.markForCheck();
      };
      refresh();
      const valueChanges = array.valueChanges.subscribe(refresh);
      const statusChanges = array.statusChanges.subscribe(() => this.changeDetector.markForCheck());
      onCleanup(() => {
        valueChanges.unsubscribe();
        statusChanges.unsubscribe();
      });
    });

    afterRenderEffect(() => {
      this.text();
      const field = this.field()?.nativeElement;
      if (!field) {
        return;
      }
      field.style.height = 'auto';
      const border = field.offsetHeight - field.clientHeight;
      field.style.height = `${field.scrollHeight + border}px`;
    });
  }

  protected onFocus(): void {
    this.editing.set(true);
    this.filterQuery.set(this.currentToken(this.text()));
    this.highlightedIndex.set(-1);
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.editing.set(true);
    this.text.set(value);
    this.syncToArray(value);
    this.filterQuery.set(this.currentToken(value));
    this.highlightedIndex.set(-1);
  }

  protected onBlur(): void {
    setTimeout(() => {
      this.editing.set(false);
      const joined = this.joinedValues();
      this.text.set(joined);
      this.syncToArray(joined);
      this.formArray().markAllAsTouched();
      this.closeSuggestions();
    }, 120);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (this.showDropdown() && this.highlightedIndex() >= 0) {
        const suggestion = this.filteredSuggestions()[this.highlightedIndex()];
        if (suggestion) {
          this.applySuggestion(suggestion);
        }
        return;
      }

      const token = this.currentToken(this.text());
      if (
        token.length >= this.minLength() &&
        this.filledCount() < this.maxItems() &&
        !/,\s*$/.test(this.text())
      ) {
        this.text.update((value) => `${value.replace(/\s*$/, '')}, `);
        this.filterQuery.set('');
        this.highlightedIndex.set(-1);
      }
      return;
    }

    if (!this.suggestions().length) {
      return;
    }

    const matches = this.filteredSuggestions();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!matches.length) {
        return;
      }
      this.highlightedIndex.update((current) => (current < matches.length - 1 ? current + 1 : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!matches.length) {
        return;
      }
      this.highlightedIndex.update((current) => (current > 0 ? current - 1 : matches.length - 1));
    } else if (event.key === 'Escape') {
      this.closeSuggestions();
    }
  }

  protected applySuggestion(suggestion: string): void {
    const parts = this.text()
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    const token = this.currentToken(this.text());
    if (token && parts.length > 0) {
      parts[parts.length - 1] = suggestion;
    } else {
      parts.push(suggestion);
    }

    const unique: string[] = [];
    const seen = new Set<string>();
    for (const part of parts) {
      const key = part.toLowerCase();
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      unique.push(part);
    }

    const next = unique.slice(0, this.maxItems()).join(', ');
    this.text.set(next);
    this.syncToArray(next);
    this.closeSuggestions();
  }

  protected invalid(): boolean {
    return this.formArray().touched && this.formArray().invalid;
  }

  protected applyChip(suggestion: string): void {
    if (this.isExactSelected(suggestion) || this.filledCount() >= this.maxItems()) {
      return;
    }

    const current = this.joinedValues();
    const next = current ? `${current}, ${suggestion}` : suggestion;
    this.text.set(next);
    this.syncToArray(next);
  }

  private availableSuggestions(): string[] {
    const selected = new Set(
      (this.formArray().value as string[])
        .map((value) => value?.trim().toLowerCase())
        .filter((value): value is string => !!value)
    );

    return this.suggestions().filter((suggestion) => !selected.has(suggestion.toLowerCase()));
  }

  private joinedValues(): string {
    return (this.formArray().value as string[])
      .map((value) => String(value ?? '').trim())
      .filter((value) => value.length > 0)
      .join(', ');
  }

  private currentToken(value: string): string {
    return value.split(',').pop()?.trim() ?? '';
  }

  private filledCount(): number {
    return (this.formArray().value as string[]).filter(
      (value) => String(value ?? '').trim().length > 0
    ).length;
  }

  private isExactSelected(value: string): boolean {
    const token = value.trim().toLowerCase();
    return (this.formArray().value as string[]).some(
      (item) => String(item ?? '').trim().toLowerCase() === token
    );
  }

  private syncToArray(raw: string): void {
    let tokens = raw
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    if (tokens.length > this.maxItems()) {
      tokens = tokens.slice(0, this.maxItems());
      this.text.set(tokens.join(', '));
    }

    const next = tokens.length > 0 ? tokens : [''];
    const array = this.formArray();

    while (array.length > next.length) {
      array.removeAt(array.length - 1, { emitEvent: false });
    }
    while (array.length < next.length) {
      array.push(createFormArrayTextControl(this.fb, this.minLength(), this.required()), {
        emitEvent: false,
      });
    }

    next.forEach((token, index) => {
      const control = array.at(index);
      if (control && control.value !== token) {
        control.setValue(token, { emitEvent: false });
      }
    });

    array.updateValueAndValidity({ emitEvent: true });
    this.selectionVersion.update((version) => version + 1);
  }

  private closeSuggestions(): void {
    this.filterQuery.set('');
    this.highlightedIndex.set(-1);
  }
}
