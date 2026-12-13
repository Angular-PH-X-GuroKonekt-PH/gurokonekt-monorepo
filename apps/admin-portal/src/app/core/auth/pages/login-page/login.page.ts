import { Component, inject, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Store, createSelectMap } from '@ngxs/store';
import { AuthSelectors } from '../../store/auth.selectors';
import * as AuthActions from '../../store/auth.actions';
import { APP_ROUTES } from '../../../../shared/constants/routes';
import { safeReturnUrl } from '../../../../shared/utils/safe-return-url.util';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Escape hatch when an account is locked out by failed sign-in attempts. */
  protected readonly forgotPasswordRoute = `/${APP_ROUTES.FORGOT_PASSWORD}`;

  protected readonly selectors = createSelectMap({
    isLoginLoading: AuthSelectors.isLoginLoading,
    errorMessage: AuthSelectors.errorMessage,
    isAuthenticated: AuthSelectors.isAuthenticated,
  });

  protected email = '';
  protected password = '';

  constructor() {
    effect(() => {
      if (this.selectors.isAuthenticated()) {
        const returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
        void (returnUrl
          ? this.router.navigateByUrl(returnUrl)
          : this.router.navigate([APP_ROUTES.DASHBOARD]));
      }
    });
  }

  protected onSubmit(): void {
    if (!this.email || !this.password) return;
    this.store.dispatch(new AuthActions.Login({ email: this.email, password: this.password }));
  }
}
