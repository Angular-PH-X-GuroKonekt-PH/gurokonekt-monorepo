import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { ModalDialogParams, NativeScriptCommonModule } from '@nativescript/angular';
import { Dialogs } from '@nativescript/core';
import type { NotificationInterface } from '@gurokonekt/models/interfaces/notification/notification.model';
import {
  NOTIFICATION_FILTERS,
  NOTIFICATION_PAGE_SIZE,
  NotificationFilter,
  bookingIdFor,
  filterNotifications,
} from '../../core/notifications/notification.helpers';
import { NotificationService } from '../../core/notifications/notification.service';
import { ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { NotificationItemComponent } from './notification-item.component';

/**
 * Web navbar notifications dropdown as a sheet. Closes with the booking id to
 * open (booking and session notifications), or null.
 */
@Component({
  selector: 'gk-notifications-sheet',
  imports: [NativeScriptCommonModule, IconComponent, NotificationItemComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, auto, *, auto" class="bg-white">
      <GridLayout row="0" columns="40, *, 40" rows="auto" class="header">
        <Label col="1" text="Notifications" class="header-title" verticalAlignment="center"></Label>
        <GridLayout col="2" width="36" height="36" accessibilityLabel="Close notifications" (tap)="close(null)">
          <gk-icon name="close" color="#6B7280" [size]="14"></gk-icon>
        </GridLayout>
      </GridLayout>

      <!-- Filter tabs -->
      <GridLayout row="1" columns="*, *, *" rows="auto" class="tabs" accessibilityLabel="Filter notifications">
        @for (tab of filters; track tab; let i = $index) {
          <Label
            [col]="i"
            [text]="tab"
            class="tab"
            [class.tab-active]="tab === filter()"
            (tap)="selectFilter(tab)"
          ></Label>
        }
      </GridLayout>

      <PullToRefresh row="2" (refresh)="onRefresh($event)" indicatorColor="#F97316">
        <ScrollView>
          <StackLayout>
            @if (!notifications.loaded()) {
              @for (i of skeletons; track i) {
                <GridLayout columns="40, *" rows="auto" class="skeleton-row">
                  <StackLayout col="0" height="40" class="skeleton-tile"></StackLayout>
                  <StackLayout col="1" class="ml-3">
                    <StackLayout height="10" width="35%" class="skeleton-bar" horizontalAlignment="left"></StackLayout>
                    <StackLayout height="12" width="70%" class="skeleton-bar mt-2" horizontalAlignment="left"></StackLayout>
                    <StackLayout height="10" class="skeleton-bar mt-2"></StackLayout>
                  </StackLayout>
                </GridLayout>
              }
            } @else if (!notifications.items().length) {
              <StackLayout class="empty">
                <GridLayout width="44" height="44" class="empty-tile" horizontalAlignment="center">
                  <gk-icon name="bell" color="#F97316" [size]="22"></gk-icon>
                </GridLayout>
                <Label text="No notifications yet" class="empty-title mt-3"></Label>
                <Label text="Updates about your bookings and sessions will appear here." class="empty-text mt-1" textWrap="true"></Label>
              </StackLayout>
            } @else if (!filtered().length) {
              <Label
                [text]="filter() === 'Unread' ? 'No unread notifications' : 'No read notifications'"
                class="empty-text py-10"
              ></Label>
            } @else {
              @for (item of visible(); track item.id) {
                <gk-notification-item
                  [notification]="item"
                  [timezone]="profile.timezone()"
                  (opened)="open(item)"
                  (markRead)="notifications.markRead(item.id)"
                ></gk-notification-item>
              }
              @if (filtered().length > visible().length) {
                <Label text="Show older" class="show-older" (tap)="limit.set(limit() + pageSize)"></Label>
              }
            }
          </StackLayout>
        </ScrollView>
      </PullToRefresh>

      <!-- Clear every notification (one DELETE each; the API has no bulk call) -->
      @if (notifications.items().length) {
        <StackLayout row="3" class="footer">
          <Button
            [text]="clearing() ? 'Clearing...' : 'Clear notifications'"
            class="clear-button"
            [isEnabled]="!clearing()"
            (tap)="clearAll()"
          ></Button>
        </StackLayout>
      }
    </GridLayout>
  `,
  styles: [
    `
      .header {
        padding: 16 12 8 12;
      }
      .header-title {
        text-align: center;
        font-size: 16;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #0f172a;
      }
      .tabs {
        border-bottom-width: 1;
        border-bottom-color: #e2e8f0;
      }
      .tab {
        text-align: center;
        padding: 10 0;
        font-size: 14;
        font-family: 'Inter-Medium', 'Inter';
        font-weight: 500;
        color: #64748b;
        border-bottom-width: 2;
        border-bottom-color: transparent;
      }
      .tab-active {
        color: #ea580c;
        border-bottom-color: #f97316;
      }
      .skeleton-row {
        padding: 14 16;
      }
      .skeleton-tile {
        border-radius: 14;
        background-color: #e2e8f0;
      }
      .skeleton-bar {
        border-radius: 4;
        background-color: #e2e8f0;
      }
      .empty {
        padding: 40 24;
      }
      .empty-tile {
        border-radius: 14;
        background-color: #fff7ed;
      }
      .empty-title {
        text-align: center;
        font-size: 15;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #0f172a;
      }
      .empty-text {
        text-align: center;
        font-size: 14;
        color: #64748b;
      }
      .footer {
        padding: 12 16;
        border-top-width: 1;
        border-top-color: #e2e8f0;
      }
      .clear-button {
        border-radius: 10;
        min-height: 44;
        background-color: #ffffff;
        border-width: 1;
        border-color: #fecaca;
        color: #dc2626;
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
      .show-older {
        text-align: center;
        padding: 14;
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #ea580c;
      }
    `,
  ],
})
export class NotificationsSheetComponent implements OnInit {
  private readonly params = inject(ModalDialogParams);
  protected readonly notifications = inject(NotificationService);
  protected readonly profile = inject(ProfileService);

  protected readonly filters = NOTIFICATION_FILTERS;
  protected readonly pageSize = NOTIFICATION_PAGE_SIZE;
  protected readonly skeletons = [1, 2, 3];
  protected readonly filter = signal<NotificationFilter>('All');
  protected readonly limit = signal(NOTIFICATION_PAGE_SIZE);
  protected readonly clearing = signal(false);

  protected readonly filtered = computed(() => filterNotifications(this.notifications.items(), this.filter()));
  protected readonly visible = computed(() => this.filtered().slice(0, this.limit()));

  ngOnInit(): void {
    void this.notifications.refresh();
  }

  protected selectFilter(tab: NotificationFilter): void {
    this.filter.set(tab);
    this.limit.set(NOTIFICATION_PAGE_SIZE);
  }

  protected async onRefresh(args: { object: { refreshing: boolean } }): Promise<void> {
    await this.notifications.refresh();
    args.object.refreshing = false;
  }

  /** Web: mark read first (errors ignored), then open the booking if there is one. */
  protected async open(item: NotificationInterface): Promise<void> {
    if (item.status !== 'READ') void this.notifications.markRead(item.id);
    const bookingId = bookingIdFor(item);
    if (bookingId) this.close(bookingId);
  }

  protected async clearAll(): Promise<void> {
    if (this.clearing()) return;
    const confirmed = await Dialogs.confirm({
      title: 'Clear notifications',
      message: 'All of your notifications will be deleted. This cannot be undone.',
      okButtonText: 'Clear',
      cancelButtonText: 'Cancel',
    });
    if (!confirmed) return;
    this.clearing.set(true);
    await this.notifications.clearAll();
    this.clearing.set(false);
    this.limit.set(NOTIFICATION_PAGE_SIZE);
  }

  protected close(bookingId: string | null): void {
    this.params.closeCallback(bookingId);
  }
}
