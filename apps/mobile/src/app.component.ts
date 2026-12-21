import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { PageRouterOutlet } from '@nativescript/angular';
import { LaunchSplashComponent } from './shared/ui/launch-splash.component';
import { ToastHostComponent } from './shared/ui/toast-host.component';

@Component({
  selector: 'ns-app',
  templateUrl: './app.component.html',
  imports: [PageRouterOutlet, ToastHostComponent, LaunchSplashComponent],
  schemas: [NO_ERRORS_SCHEMA],
})
export class AppComponent {}
