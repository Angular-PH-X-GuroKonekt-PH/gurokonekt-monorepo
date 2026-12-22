import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Header } from '../header/header';
import { Footer } from '../footer/footer';
import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal.directive';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';

/** How to delete a GuroKonekt account; the account deletion URL given to Google Play and the App Store. */
@Component({
  selector: 'app-delete-account',
  imports: [RouterLink, Header, Footer, ScrollRevealDirective, TranslatePipe],
  templateUrl: './delete-account.html',
})
export class DeleteAccount {
  readonly supportEmail = 'support@gurokonekt.com';
  readonly steps = ['deleteAccount.step1', 'deleteAccount.step2', 'deleteAccount.step3', 'deleteAccount.step4'] as const;
}
