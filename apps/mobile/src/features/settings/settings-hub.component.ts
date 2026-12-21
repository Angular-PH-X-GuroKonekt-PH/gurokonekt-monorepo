import { Component, NO_ERRORS_SCHEMA, OnInit, ViewContainerRef, computed, inject } from '@angular/core';
import { ModalDialogService, NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Dialogs, Utils } from '@nativescript/core';
import { environment } from '../../environments/environment';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { SessionService } from '../../core/auth/session.service';
import { ScreenService } from '../../core/layout/screen.service';
import { ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { DeactivateModalComponent } from './deactivate-modal.component';
import { roleLabel } from './settings.helpers';

interface NavRow {
  label: string;
  description: string;
  icon: string;
  route: string;
}

/** Web profile-settings sidebar, Profile group (same order, labels and icons). */
const PROFILE_ROWS: NavRow[] = [
  { label: 'Overview', description: 'Account identity', icon: 'user', route: 'overview' },
  { label: 'Edit Profile', description: 'Details & picture', icon: 'pencil-square', route: 'edit' },
  { label: 'Achievements', description: 'Badges you have earned', icon: 'star', route: 'achievements' },
  { label: 'Sign-in methods', description: 'Password, Google & passkeys', icon: 'user-circle', route: 'sign-in-methods' },
  { label: 'Passkeys', description: 'Sign in without a password', icon: 'locked-closed', route: 'passkeys' },
];

/**
 * Profile tab: the web navbar avatar menu plus the Profile Settings sidebar.
 * Each Profile row opens its section as a pushed screen; Security rows open
 * the reset page (on the website) or the deactivation modal.
 */
@Component({
  selector: 'gk-settings-hub',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  styleUrls: ['./settings.css'],
  template: `
    <ScrollView>
      <StackLayout [width]="screen.contentWidth()" horizontalAlignment="center" class="px-4 py-6">
        <Label text="Profile Settings" class="section-heading" textWrap="true"></Label>
        <Label text="Review your account identity and update your profile details." class="section-sub" textWrap="true"></Label>

        <!-- Identity -->
        <GridLayout columns="auto, *" rows="auto" class="s-card s-card-pad mt-5">
          <Image col="0" [src]="profile.avatarUrl()" width="64" height="64" class="avatar" stretch="aspectFill"></Image>
          <StackLayout col="1" class="ml-4" verticalAlignment="center">
            <Label [text]="name()" class="text-lg font-bold text-gray-900" textWrap="true"></Label>
            <Label [text]="email()" class="text-sm text-gray-500" textWrap="true"></Label>
            <Label
              [text]="role()"
              class="pill mt-2"
              [class.pill-blue]="role() === 'Mentor'"
              [class.pill-orange]="role() !== 'Mentor'"
              horizontalAlignment="left"
            ></Label>
          </StackLayout>
        </GridLayout>

        <Label text="PROFILE" class="eyebrow mt-6 mb-2 ml-1"></Label>
        <StackLayout class="s-card">
          @for (row of profileRows; track row.route; let last = $last) {
            <GridLayout columns="auto, *, auto" rows="auto" class="row" [class.row-last]="last" (tap)="open(row.route)">
              <GridLayout col="0" class="row-icon" verticalAlignment="center">
                <gk-icon [name]="row.icon" color="#475569" [size]="20"></gk-icon>
              </GridLayout>
              <StackLayout col="1" class="ml-3" verticalAlignment="center">
                <Label [text]="row.label" class="row-title"></Label>
                <Label [text]="row.description" class="row-sub" textWrap="true"></Label>
              </StackLayout>
              <gk-icon col="2" name="chevron-right" color="#9CA3AF" [size]="18" verticalAlignment="center"></gk-icon>
            </GridLayout>
          }
        </StackLayout>

        <Label text="SECURITY" class="eyebrow mt-6 mb-2 ml-1"></Label>
        <StackLayout class="s-card">
          <GridLayout columns="auto, *, auto" rows="auto" class="row" (tap)="changePassword()">
            <GridLayout col="0" class="row-icon" verticalAlignment="center">
              <gk-icon name="mail" color="#475569" [size]="20"></gk-icon>
            </GridLayout>
            <StackLayout col="1" class="ml-3" verticalAlignment="center">
              <Label text="Change Password" class="row-title"></Label>
              <Label text="Send reset email" class="row-sub"></Label>
            </StackLayout>
            <gk-icon col="2" name="chevron-right" color="#9CA3AF" [size]="18" verticalAlignment="center"></gk-icon>
          </GridLayout>
          <GridLayout columns="auto, *, auto" rows="auto" class="row row-last" (tap)="deactivate()">
            <GridLayout col="0" class="row-icon row-icon-danger" verticalAlignment="center">
              <gk-icon name="locked-closed" color="#DC2626" [size]="20"></gk-icon>
            </GridLayout>
            <StackLayout col="1" class="ml-3" verticalAlignment="center">
              <Label text="Deactivate Account" class="row-title" color="#B91C1C"></Label>
              <Label text="Temporarily deactivate your account" class="row-sub" textWrap="true"></Label>
            </StackLayout>
            <gk-icon col="2" name="chevron-right" color="#9CA3AF" [size]="18" verticalAlignment="center"></gk-icon>
          </GridLayout>
        </StackLayout>

        <Button text="Sign out" class="sign-out mt-6" (tap)="signOut()"></Button>
      </StackLayout>
    </ScrollView>
  `,
  styles: [
    `
      .avatar {
        border-radius: 32;
        border-width: 2;
        border-color: #fed7aa;
      }
      .row-icon-danger {
        background-color: #fef2f2;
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
export class SettingsHubComponent implements OnInit {
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly session = inject(SessionService);
  private readonly router = inject(RouterExtensions);
  private readonly modal = inject(ModalDialogService);
  private readonly vcr = inject(ViewContainerRef);
  protected readonly profile = inject(ProfileService);
  protected readonly screen = inject(ScreenService);

  protected readonly profileRows = PROFILE_ROWS;
  protected readonly role = computed(() => roleLabel(this.sessionStore.session()?.user.role));
  /** Web navbar: "first last", else the role; email else "No email available". */
  protected readonly name = computed(() => {
    const p = this.profile.profile();
    const full = `${p?.firstName ?? ''} ${p?.lastName ?? ''}`.trim();
    return full || this.sessionStore.session()?.user.fullName || this.role();
  });
  protected readonly email = computed(
    () => this.profile.profile()?.email || this.sessionStore.session()?.user.email || 'No email available',
  );

  ngOnInit(): void {
    void this.profile.ensureLoaded();
  }

  protected open(route: string): void {
    this.router.navigate(['/settings', route]);
  }

  /**
   * Password resets finish on the website: the API builds the emailed link from the
   * request's Origin, which the app doesn't send, so the request is made there too.
   */
  protected changePassword(): void {
    Utils.openUrl(`${environment.webAppUrl}/forgot-password`);
  }

  protected deactivate(): void {
    void this.modal.showModal(DeactivateModalComponent, {
      viewContainerRef: this.vcr,
      fullscreen: false,
      animated: true,
      ios: { presentationStyle: UIModalPresentationStyle.FormSheet },
    });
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
