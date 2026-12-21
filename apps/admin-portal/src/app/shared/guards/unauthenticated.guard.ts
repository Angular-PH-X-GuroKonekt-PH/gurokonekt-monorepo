import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { Store } from '@ngxs/store';
import { AuthSelectors } from '../../core/auth/store/auth.selectors';
import { APP_ROUTES } from '../constants/routes';
import { safeReturnUrl } from '../utils/safe-return-url.util';

export const unauthenticatedGuard: CanActivateFn = (route): boolean | UrlTree => {
  const store = inject(Store);
  const router = inject(Router);

  const isAuthenticated = store.selectSnapshot(AuthSelectors.isAuthenticated);

  if (isAuthenticated) {
    const returnUrl = safeReturnUrl(route.queryParamMap.get('returnUrl'));
    return returnUrl ? router.parseUrl(returnUrl) : router.createUrlTree([APP_ROUTES.DASHBOARD]);
  }

  return true;
};
