import { Component, NO_ERRORS_SCHEMA, OnInit, ViewContainerRef, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { ModalDialogService, NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import { filter } from 'rxjs';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { ScreenService } from '../../core/layout/screen.service';
import { NotificationService } from '../../core/notifications/notification.service';
import { ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { NotificationsSheetComponent } from '../notifications/notifications-sheet.component';
import { TimezonePromptComponent } from '../../shared/ui/timezone-prompt.component';
import { UserTimezoneService } from '../../core/profile/user-timezone.service';

export interface ShellTab {
  path: string;
  label: string;
  icon: string;
}

/** Web layouts/layout.ts nav items, per role, plus Profile Settings as the last tab. */
const MENTEE_TABS: ShellTab[] = [
  { path: 'dashboard', label: 'Dashboard', icon: 'chart-bar' },
  { path: 'find-mentors', label: 'Find Mentors', icon: 'users' },
  { path: 'bookings', label: 'Bookings', icon: 'book-open' },
  { path: 'profile', label: 'Profile', icon: 'cog-6-tooth' },
];
const MENTOR_TABS: ShellTab[] = [
  { path: 'dashboard', label: 'Dashboard', icon: 'squares-2x2' },
  { path: 'bookings', label: 'Bookings', icon: 'book-open' },
  { path: 'availability', label: 'Availability', icon: 'calendar-days' },
  { path: 'profile', label: 'Profile', icon: 'cog-6-tooth' },
];

/**
 * Signed-in app shell: header (web navbar), tab content, bottom tab bar
 * (replaces the web sidebar, design.md §5).
 */
@Component({
  selector: 'gk-shell',
  imports: [NativeScriptCommonModule, RouterOutlet, IconComponent, TimezonePromptComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, *, auto" class="bg-gray-50" (layoutChanged)="onLayout($event)">
      <!-- Header -->
      <GridLayout row="0" columns="auto, *, auto, auto" rows="auto" class="header bg-white">
        <Image col="0" src="~/assets/logos/logo-light.png" width="32" height="32" stretch="aspectFit" verticalAlignment="center"></Image>
        @if (isMentor()) {
          <StackLayout col="1" class="ml-2" verticalAlignment="center">
            <Label text="GuroKonekt" class="text-lg font-bold text-brand"></Label>
            <Label text="Mentor Workspace" class="text-xs text-gray-500"></Label>
          </StackLayout>
        } @else {
          <Label col="1" class="ml-2 text-xl font-bold" verticalAlignment="center">
            <FormattedString>
              <Span text="Guro" color="#1E3A8A"></Span>
              <Span text="Konekt" color="#F97316"></Span>
            </FormattedString>
          </Label>
        }
        <!-- Notifications bell (web navbar) -->
        <GridLayout col="2" width="40" height="40" class="mr-2" verticalAlignment="center" accessibilityLabel="Notifications" (tap)="openNotifications()">
          <gk-icon name="bell" color="#475569" [size]="24"></gk-icon>
          @if (notifications.unreadCount() > 0) {
            <Label
              [text]="notifications.unreadCount()"
              class="bell-badge"
              horizontalAlignment="right"
              verticalAlignment="top"
            ></Label>
          }
        </GridLayout>
        <Image
          col="3"
          [src]="profile.avatarUrl()"
          width="36"
          height="36"
          class="header-avatar"
          stretch="aspectFill"
          verticalAlignment="center"
          accessibilityLabel="Profile"
          (tap)="go('profile')"
        ></Image>
      </GridLayout>

      <!-- Tab content -->
      <GridLayout row="1">
        <router-outlet></router-outlet>
      </GridLayout>

      <!-- Bottom tab bar -->
      <GridLayout row="2" [columns]="tabColumns()" rows="auto" class="tab-bar bg-white">
        @for (tab of tabs(); track tab.path; let i = $index) {
          <StackLayout [col]="i" class="tab" accessibilityRole="button" [accessibilityLabel]="tab.label" (tap)="go(tab.path)">
            <gk-icon [name]="tab.icon" [color]="tab.path === active() ? '#F97316' : '#9CA3AF'" [size]="24" horizontalAlignment="center"></gk-icon>
            <Label
              [text]="tab.label"
              class="tab-label"
              [class.tab-label-active]="tab.path === active()"
              horizontalAlignment="center"
            ></Label>
          </StackLayout>
        }
      </GridLayout>

      <!-- Web timezone-mismatch dialog -->
      @if (timezone.shouldPrompt()) {
        <GridLayout row="0" rowSpan="3">
          <gk-timezone-prompt></gk-timezone-prompt>
        </GridLayout>
      }
    </GridLayout>
  `,
  styles: [
    `
      .header {
        padding: 10 16;
        border-bottom-width: 1;
        border-bottom-color: #f3f4f6;
      }
      .bell-badge {
        min-width: 18;
        height: 18;
        border-radius: 9;
        border-width: 2;
        border-color: #ffffff;
        background-color: #f97316;
        color: #ffffff;
        padding: 0 4;
        font-size: 10;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        text-align: center;
      }
      .header-avatar {
        border-radius: 18;
        border-width: 1;
        border-color: #e5e7eb;
      }
      .tab-bar {
        border-top-width: 1;
        border-top-color: #e5e7eb;
        padding: 6 0;
      }
      .tab {
        padding: 4 0;
      }
      .tab-label {
        margin-top: 2;
        font-size: 11;
        font-family: 'Inter-Medium', 'Inter';
        font-weight: 500;
        color: #9ca3af;
      }
      .tab-label-active {
        color: #f97316;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
    `,
  ],
})
export class ShellComponent implements OnInit {
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly router = inject(Router);
  private readonly routerExtensions = inject(RouterExtensions);
  private readonly modal = inject(ModalDialogService);
  private readonly vcr = inject(ViewContainerRef);
  protected readonly profile = inject(ProfileService);
  protected readonly notifications = inject(NotificationService);
  protected readonly timezone = inject(UserTimezoneService);
  protected readonly screen = inject(ScreenService);

  protected readonly isMentor = computed(() => this.sessionStore.session()?.user.role?.toLowerCase() === 'mentor');
  protected readonly tabs = computed(() => (this.isMentor() ? MENTOR_TABS : MENTEE_TABS));
  protected readonly tabColumns = computed(() => this.tabs().map(() => '*').join(', '));
  protected readonly active = signal('dashboard');

  constructor() {
    inject(Page).actionBarHidden = true;
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.syncActive(event.urlAfterRedirects));
  }

  ngOnInit(): void {
    this.syncActive(this.router.url);
    void this.profile.ensureLoaded();
  }

  protected onLayout(args: { object: { getActualSize(): { width: number; height: number } } }): void {
    const size = args.object.getActualSize();
    this.screen.updateFromSize(size.width, size.height);
  }

  /** Opens the notifications sheet; a booking or session notification opens its booking. */
  protected async openNotifications(): Promise<void> {
    const bookingId = (await this.modal.showModal(NotificationsSheetComponent, {
      viewContainerRef: this.vcr,
      fullscreen: __ANDROID__,
      animated: true,
      ios: { presentationStyle: UIModalPresentationStyle.PageSheet },
    })) as string | null | undefined;
    if (bookingId) this.routerExtensions.navigate(['/booking', bookingId]);
  }

  protected go(path: string): void {
    if (path === this.active()) return;
    this.routerExtensions.navigate(['/home', path], { animated: false });
  }

  private syncActive(url: string): void {
    const match = url.match(/^\/home\/([^/?]+)/);
    if (match) this.active.set(match[1]);
  }
}
