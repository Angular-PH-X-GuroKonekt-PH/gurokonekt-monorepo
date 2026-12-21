import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { ScreenService } from '../../core/layout/screen.service';
import { ProfileService, resolveAvatarUrl } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { SettingsTopBarComponent } from './settings-top-bar.component';
import { initials, roleLabel, statusLabel } from './settings.helpers';

const STATUS_DOT: Record<string, string> = { Active: '#10B981', Rejected: '#EF4444' };

/** Web profile-overview-section: identity header and account basics. */
@Component({
  selector: 'gk-settings-overview',
  imports: [NativeScriptCommonModule, IconComponent, SettingsTopBarComponent],
  schemas: [NO_ERRORS_SCHEMA],
  styleUrls: ['./settings.css'],
  template: `
    <GridLayout rows="auto, *" class="bg-gray-50">
      <gk-settings-top-bar row="0" title="Overview"></gk-settings-top-bar>
      <ScrollView row="1">
        <StackLayout [width]="screen.contentWidth()" horizontalAlignment="center" class="px-4 py-5">
          <GridLayout columns="*, auto" rows="auto">
            <StackLayout col="0">
              <Label text="Profile Overview" class="section-heading"></Label>
              <Label [text]="description()" class="section-sub" textWrap="true"></Label>
            </StackLayout>
            <GridLayout col="1" columns="auto, auto" rows="auto" class="edit-button ml-3" verticalAlignment="top" (tap)="edit()">
              <gk-icon col="0" name="pencil" color="#334155" [size]="14"></gk-icon>
              <Label col="1" text="Edit" class="edit-text ml-1" verticalAlignment="center"></Label>
            </GridLayout>
          </GridLayout>

          @if (loading()) {
            <GridLayout columns="auto, *" rows="auto" class="mt-5">
              <ActivityIndicator col="0" busy="true" color="#F97316" width="20" height="20"></ActivityIndicator>
              <Label col="1" text="Loading profile overview..." class="ml-2 text-sm text-slate-500" verticalAlignment="center"></Label>
            </GridLayout>
          }
          @if (error()) {
            <Label [text]="error()" class="banner banner-red mt-5 text-sm text-red-700" textWrap="true"></Label>
          }

          @if (data(); as d) {
            <StackLayout class="s-card mt-5">
              <!-- Identity header -->
              <GridLayout columns="auto, *" rows="auto" class="identity">
                @if (d.avatarUrl) {
                  <Image col="0" [src]="d.avatarUrl" width="80" height="80" class="avatar" stretch="aspectFill"></Image>
                } @else {
                  <GridLayout col="0" width="80" height="80" class="avatar-initials">
                    <Label [text]="initialsText()" class="initials-text"></Label>
                  </GridLayout>
                }
                <StackLayout col="1" class="ml-4" verticalAlignment="center">
                  <Label [text]="d.fullName" class="text-xl font-semibold text-slate-900" textWrap="true"></Label>
                  <Label
                    [text]="accountType()"
                    class="pill mt-1"
                    [class.pill-blue]="isMentor()"
                    [class.pill-orange]="!isMentor()"
                    horizontalAlignment="left"
                  ></Label>
                  <Label [text]="d.email" class="mt-1 text-sm text-slate-500" textWrap="true"></Label>
                </StackLayout>
              </GridLayout>

              <!-- Basic info -->
              <StackLayout class="s-card-pad">
                <Label text="FULL NAME" class="eyebrow"></Label>
                <Label [text]="d.fullName" class="value" textWrap="true"></Label>

                <Label text="EMAIL" class="eyebrow mt-5"></Label>
                <Label [text]="d.email" class="value" textWrap="true"></Label>

                <Label text="ACCOUNT TYPE" class="eyebrow mt-5"></Label>
                <Label [text]="accountType()" class="value"></Label>

                @if (isMentor()) {
                  <Label text="MENTOR STATUS" class="eyebrow mt-5"></Label>
                  <GridLayout columns="auto, auto" rows="auto" class="mt-2" horizontalAlignment="left">
                    <StackLayout col="0" width="8" height="8" class="dot" [backgroundColor]="statusDot()" verticalAlignment="center"></StackLayout>
                    <Label col="1" [text]="status()" class="value ml-2" marginTop="0" verticalAlignment="center"></Label>
                  </GridLayout>
                }
              </StackLayout>
            </StackLayout>
          } @else if (!loading()) {
            <Label text="No profile information is available yet." class="empty mt-5" textWrap="true"></Label>
          }
        </StackLayout>
      </ScrollView>
    </GridLayout>
  `,
  styles: [
    `
      .edit-button {
        border-radius: 10;
        border-width: 1;
        border-color: #cbd5e1;
        background-color: #ffffff;
        padding: 8 12;
      }
      .edit-text {
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #334155;
      }
      .identity {
        padding: 20;
        border-bottom-width: 1;
        border-bottom-color: #e2e8f0;
        background: linear-gradient(to bottom right, #f8fafc, #ffffff, #fff7ed);
        border-top-left-radius: 16;
        border-top-right-radius: 16;
      }
      .avatar {
        border-radius: 40;
        border-width: 4;
        border-color: #ffffff;
      }
      .avatar-initials {
        border-radius: 40;
        background: linear-gradient(to bottom right, #2563eb, #1e40af);
      }
      .initials-text {
        color: #ffffff;
        font-size: 24;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        text-align: center;
        vertical-align: middle;
      }
      .dot {
        border-radius: 4;
      }
      .empty {
        border-radius: 12;
        border-width: 1;
        border-color: #e2e8f0;
        border-style: dashed;
        background-color: #f8fafc;
        padding: 32 16;
        text-align: center;
        font-size: 14;
        color: #64748b;
      }
    `,
  ],
})
export class SettingsOverviewComponent implements OnInit {
  private readonly profile = inject(ProfileService);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly router = inject(RouterExtensions);
  protected readonly screen = inject(ScreenService);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  /** Fetched profile, else the signed-in user (web falls back to the auth store). */
  protected readonly data = computed(() => {
    const p = this.profile.profile();
    const user = this.sessionStore.session()?.user;
    if (!p && !user) return null;
    const fullName = `${p?.firstName ?? ''} ${p?.lastName ?? ''}`.trim() || p?.fullName || user?.fullName || 'User';
    return {
      fullName,
      email: p?.email || user?.email || '',
      role: p?.role || user?.role || 'mentee',
      status: p?.status || user?.status || 'active',
      avatarUrl: p ? resolveAvatarUrl(p, '') : '',
    };
  });
  protected readonly isMentor = computed(() => (this.data()?.role ?? '').toLowerCase() === 'mentor');
  protected readonly accountType = computed(() => roleLabel(this.data()?.role));
  protected readonly status = computed(() => statusLabel(this.data()?.status));
  protected readonly statusDot = computed(() => STATUS_DOT[this.status()] ?? '#FBBF24');
  protected readonly initialsText = computed(() => initials(this.data()?.fullName ?? ''));
  protected readonly description = computed(() =>
    this.isMentor()
      ? 'Review your mentor profile basics and account identity details.'
      : 'Review your mentee profile basics and account identity details.',
  );

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const result = await this.profile.load();
    if (!result) this.error.set('Unable to load profile overview right now.');
    this.loading.set(false);
  }

  protected edit(): void {
    this.router.navigate(['/settings', 'edit']);
  }
}
