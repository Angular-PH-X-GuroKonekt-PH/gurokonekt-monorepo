import { Component, NO_ERRORS_SCHEMA, input } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';

/** Wordmark + page title, like the web registration shell header. */
@Component({
  selector: 'gk-registration-header',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout [class.mb-6]="tablet()" [class.mb-3]="!tablet()">
      <Label horizontalAlignment="center" [class.text-2xl]="!tablet()" [class.text-3xl]="tablet()" class="font-bold">
        <FormattedString>
          <Span text="Guro" color="#1E3A8A"></Span>
          <Span text="Konekt" color="#F97316"></Span>
        </FormattedString>
      </Label>
      @if (title()) {
        <Label
          [text]="title()"
          class="font-bold text-brand text-center mt-4"
          [class.text-2xl]="!tablet()"
          [class.text-3xl]="tablet()"
          textWrap="true"
        ></Label>
      }
      @if (subtitle()) {
        <Label [text]="subtitle()" class="text-gray-600 text-center mt-2" [class.text-sm]="!tablet()" [class.text-base]="tablet()" textWrap="true"></Label>
      }
    </StackLayout>
  `,
})
export class RegistrationHeaderComponent {
  readonly title = input('');
  readonly subtitle = input('');
  readonly tablet = input(false);
}
