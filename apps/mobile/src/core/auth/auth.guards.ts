import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthSessionStore } from './auth-session';
import { PostLoginService } from './post-login.service';
import { requiresProfileSetup } from './profile-completion';

/** App start: a saved session continues where it left off, otherwise Login. */
export const entryGuard: CanActivateFn = async (): Promise<UrlTree> => {
  const router = inject(Router);
  const postLogin = inject(PostLoginService);
  if (!(await postLogin.restore())) return router.createUrlTree(['/login']);
  return router.createUrlTree(await postLogin.nextRoute());
};

/** Signed-in screens need a session (web securitySetupPageGuard / dashboardAccessGuard). */
export const signedInGuard: CanActivateFn = (): boolean | UrlTree => {
  return inject(AuthSessionStore).session() ? true : inject(Router).createUrlTree(['/login']);
};

/** Profile setup only while it's still required (web profileSetupAccessGuard). */
export const profileSetupGuard: CanActivateFn = (): boolean | UrlTree => {
  const user = inject(AuthSessionStore).session()?.user;
  const router = inject(Router);
  if (!user) return router.createUrlTree(['/login']);
  return requiresProfileSetup(user.role, user.isProfileComplete, user.isMentorProfileComplete)
    ? true
    : router.createUrlTree(['/home']);
};

/** Login and Register are for signed-out users (web unauthenticatedGuard). */
export const signedOutGuard: CanActivateFn = async (): Promise<boolean | UrlTree> => {
  if (!inject(AuthSessionStore).session()) return true;
  return inject(Router).createUrlTree(await inject(PostLoginService).nextRoute());
};
