import { Component, NO_ERRORS_SCHEMA, computed, inject } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { MenteeDashboardComponent } from '../dashboard/mentee-dashboard.component';
import { MentorDashboardComponent } from '../dashboard/mentor-dashboard.component';
import { BookingsPageComponent } from '../bookings/bookings-page.component';

/** Dashboard tab: the role decides which dashboard (web menteeCanMatch / mentorCanMatch). */
@Component({
  selector: 'gk-dashboard-tab',
  imports: [NativeScriptCommonModule, MenteeDashboardComponent, MentorDashboardComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    @if (isMentor()) {
      <gk-mentor-dashboard></gk-mentor-dashboard>
    } @else {
      <gk-mentee-dashboard></gk-mentee-dashboard>
    }
  `,
})
export class DashboardTabComponent {
  private readonly sessionStore = inject(AuthSessionStore);
  protected readonly isMentor = computed(() => this.sessionStore.session()?.user.role?.toLowerCase() === 'mentor');
}

/** Bookings tab: the role decides mentee or mentor booking overview. */
@Component({
  selector: 'gk-bookings-tab',
  imports: [NativeScriptCommonModule, BookingsPageComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `<gk-bookings-page [viewer]="isMentor() ? 'mentor' : 'mentee'"></gk-bookings-page>`,
})
export class BookingsTabComponent {
  private readonly sessionStore = inject(AuthSessionStore);
  protected readonly isMentor = computed(() => this.sessionStore.session()?.user.role?.toLowerCase() === 'mentor');
}
