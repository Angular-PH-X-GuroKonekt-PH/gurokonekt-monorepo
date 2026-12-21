import { Component, NO_ERRORS_SCHEMA, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { Dialogs, Utils } from '@nativescript/core';
import { environment } from '../../environments/environment';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { SessionService } from '../../core/auth/session.service';
import { ScreenService } from '../../core/layout/screen.service';
import { ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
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

/** Tabs whose screens come in later phases: title + link to the same page on the website. */
@Component({
  selector: 'gk-coming-soon-tab',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout [width]="screen.contentWidth()" horizontalAlignment="center" verticalAlignment="center" class="px-8">
      <GridLayout width="64" height="64" class="icon-tile" horizontalAlignment="center">
        <gk-icon [name]="data.icon" color="#F97316" [size]="32"></gk-icon>
      </GridLayout>
      <Label [text]="data.title" class="mt-5 text-2xl font-bold text-gray-900 text-center"></Label>
      <Label text="This section is coming to the app soon." class="mt-2 text-sm text-gray-600 text-center" textWrap="true"></Label>
      <Button text="Open on the website" class="open-button mt-6" (tap)="open()"></Button>
    </StackLayout>
  `,
  styles: [
    `
      .icon-tile {
        border-radius: 20;
        background-color: #fff7ed;
      }
      .open-button {
        border-radius: 999;
        padding: 10 24;
        background-color: #f97316;
        color: #ffffff;
        font-size: 15;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
    `,
  ],
})
export class ComingSoonTabComponent {
  protected readonly screen = inject(ScreenService);
  protected readonly data = inject(ActivatedRoute).snapshot.data as { title: string; icon: string; webPath: string };

  protected open(): void {
    Utils.openUrl(`${environment.webAppUrl}/${this.data.webPath}`);
  }
}

/**
 * Profile tab (phase 1): the web navbar's avatar menu — avatar, name, email,
 * "Profile Settings" (on the website for now) and "Sign out".
 */
@Component({
  selector: 'gk-profile-tab',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <ScrollView>
      <StackLayout [width]="screen.contentWidth()" horizontalAlignment="center" class="px-4 py-6">
        <StackLayout class="card bg-white" horizontalAlignment="stretch">
          <Image [src]="profile.avatarUrl()" width="96" height="96" class="avatar" stretch="aspectFill" horizontalAlignment="center"></Image>
          <Label [text]="name()" class="mt-4 text-xl font-bold text-gray-900 text-center" textWrap="true"></Label>
          <Label [text]="roleLabel()" class="role-pill mt-2" horizontalAlignment="center"></Label>
          <Label [text]="email()" class="mt-2 text-sm text-gray-500 text-center" textWrap="true"></Label>
        </StackLayout>

        <StackLayout class="card bg-white mt-4 list">
          <GridLayout columns="auto, *, auto" rows="auto" class="list-row" (tap)="openSettings()">
            <gk-icon col="0" name="cog-6-tooth" color="#4B5563" [size]="22"></gk-icon>
            <Label col="1" text="Profile Settings" class="ml-3 text-base text-gray-900" verticalAlignment="center"></Label>
            <gk-icon col="2" name="chevron-right" color="#9CA3AF" [size]="18"></gk-icon>
          </GridLayout>
        </StackLayout>

        <Button text="Sign out" class="sign-out mt-6" (tap)="signOut()"></Button>
      </StackLayout>
    </ScrollView>
  `,
  styles: [
    `
      .card {
        border-radius: 16;
        border-width: 1;
        border-color: #e5e7eb;
        padding: 24;
      }
      .list {
        padding: 0;
      }
      .list-row {
        padding: 16;
      }
      .avatar {
        border-radius: 48;
        border-width: 2;
        border-color: #fed7aa;
      }
      .role-pill {
        border-radius: 999;
        padding: 4 12;
        background-color: #fff7ed;
        color: #c2410c;
        font-size: 12;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .sign-out {
        border-radius: 12;
        min-height: 48;
        background-color: #ffffff;
        border-width: 1;
        border-color: #fecaca;
        color: #dc2626;
        font-size: 15;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
    `,
  ],
})
export class ProfileTabComponent {
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly session = inject(SessionService);
  protected readonly profile = inject(ProfileService);
  protected readonly screen = inject(ScreenService);

  private readonly isMentor = computed(() => this.sessionStore.session()?.user.role?.toLowerCase() === 'mentor');
  protected readonly roleLabel = computed(() => (this.isMentor() ? 'Mentor' : 'Mentee'));
  /** Web navbar: "first last", else the role; email else "No email available". */
  protected readonly name = computed(() => {
    const p = this.profile.profile();
    const full = `${p?.firstName ?? ''} ${p?.lastName ?? ''}`.trim();
    return full || this.sessionStore.session()?.user.fullName || this.roleLabel();
  });
  protected readonly email = computed(
    () => this.profile.profile()?.email || this.sessionStore.session()?.user.email || 'No email available',
  );

  protected openSettings(): void {
    Utils.openUrl(`${environment.webAppUrl}/settings`);
  }

  protected async signOut(): Promise<void> {
    const confirmed = await Dialogs.confirm({
      title: 'Sign out',
      message: 'Are you sure you want to sign out?',
      okButtonText: 'Sign out',
      cancelButtonText: 'Cancel',
    });
    if (confirmed) this.session.signOut();
  }
}
