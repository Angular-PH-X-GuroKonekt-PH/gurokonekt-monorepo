import {
  ModalDialogService,
  registerElement,
  bootstrapApplication,
  provideNativeScriptHttpClient,
  provideNativeScriptNgZone,
  provideNativeScriptRouter,
  runNativeScriptAngularApp,
} from '@nativescript/angular';
import { provideZonelessChangeDetection } from '@angular/core';
import { withInterceptorsFromDi } from '@angular/common/http';
import { routes } from './app.routes';
import { AppComponent } from './app.component';

// Inline SVG (icons, badge art), used by gk-icon and gk-badge-hex.
registerElement('SVGView', () => require('@nativescript-community/ui-svg').SVGView);
// Pull-to-refresh around the Bookings lists.
registerElement('PullToRefresh', () => require('@nativescript-community/ui-pulltorefresh').PullToRefresh);

/**
 * Disable zone by setting this to true
 * Then also adjust polyfills.ts (see note there)
 */
const EXPERIMENTAL_ZONELESS = false;

runNativeScriptAngularApp({
  appModuleBootstrap: () => {
    return bootstrapApplication(AppComponent, {
      providers: [
        provideNativeScriptHttpClient(withInterceptorsFromDi()),
        provideNativeScriptRouter(routes),
        // Used by the searchable select fields (country, timezone, language).
        ModalDialogService,
        EXPERIMENTAL_ZONELESS
          ? provideZonelessChangeDetection()
          : provideNativeScriptNgZone(),
      ],
    });
  },
});
