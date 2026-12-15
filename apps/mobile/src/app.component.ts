import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { PageRouterOutlet } from '@nativescript/angular';
import { ToastHostComponent } from './shared/ui/toast-host.component';

@Component({
  selector: 'ns-app',
  templateUrl: './app.component.html',
  imports: [PageRouterOutlet, ToastHostComponent],
  schemas: [NO_ERRORS_SCHEMA],
})
export class AppComponent {}
