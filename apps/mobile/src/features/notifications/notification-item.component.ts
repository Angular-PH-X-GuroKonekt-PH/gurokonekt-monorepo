import { Component, NO_ERRORS_SCHEMA, computed, input, output } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import type { NotificationInterface } from '@gurokonekt/models/interfaces/notification/notification.model';
import { formatInTimezone } from '../../core/device/date-format';
import { notificationLook } from '../../core/notifications/notification.helpers';
import { IconComponent } from '../../shared/ui/icon.component';

/** Web navbar-notification-item: type tile, pill, unread dot, time, title, message, mark-as-read check. */
@Component({
  selector: 'gk-notification-item',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout
      columns="auto, *, auto"
      rows="auto"
      class="item"
      [backgroundColor]="unread() ? '#FFFAF5' : '#FFFFFF'"
      [accessibilityLabel]="'Open notification: ' + notification().title"
      (tap)="opened.emit()"
    >
      <GridLayout
        col="0"
        width="40"
        height="40"
        class="tile"
        [backgroundColor]="look().tile.bg"
        [borderColor]="look().tile.ring"
        verticalAlignment="top"
      >
        <gk-icon [name]="look().icon" [color]="look().tile.fg" [size]="20"></gk-icon>
      </GridLayout>

      <StackLayout col="1" class="ml-3">
        <GridLayout columns="auto, auto, *" rows="auto">
          <Label
            col="0"
            [text]="look().label.toUpperCase()"
            class="pill"
            [backgroundColor]="look().pill.bg"
            [color]="look().pill.fg"
            [borderColor]="look().pill.border"
            verticalAlignment="center"
          ></Label>
          @if (unread()) {
            <StackLayout col="1" width="10" height="10" class="dot ml-2" verticalAlignment="center"></StackLayout>
          }
          <Label col="2" [text]="time()" class="time" verticalAlignment="center"></Label>
        </GridLayout>
        <Label [text]="notification().title" class="title mt-2" textWrap="true"></Label>
        <Label [text]="notification().message" class="message mt-1" textWrap="true"></Label>
      </StackLayout>

      @if (unread()) {
        <!-- Quick "Mark as read" -->
        <GridLayout
          col="2"
          width="32"
          height="32"
          class="check ml-1"
          verticalAlignment="top"
          accessibilityRole="button"
          [accessibilityLabel]="'Mark as read: ' + notification().title"
          (tap)="markRead.emit()"
        >
          <gk-icon name="check-mark" color="#EA580C" [size]="16" [strokeWidth]="2"></gk-icon>
        </GridLayout>
      }
    </GridLayout>
  `,
  styles: [
    `
      .item {
        padding: 14 16;
        border-bottom-width: 1;
        border-bottom-color: #e2e8f0;
      }
      .tile {
        border-radius: 14;
        border-width: 1;
      }
      .pill {
        border-radius: 999;
        border-width: 1;
        padding: 1 8;
        font-size: 11;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        letter-spacing: 0.04;
      }
      .dot {
        border-radius: 5;
        background-color: #f97316;
      }
      .time {
        text-align: right;
        font-size: 12;
        color: #64748b;
      }
      .title {
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #0f172a;
      }
      .message {
        font-size: 14;
        color: #475569;
      }
      .check {
        border-radius: 16;
        border-width: 1;
        border-color: #fed7aa;
        background-color: #fff7ed;
      }
    `,
  ],
})
export class NotificationItemComponent {
  readonly notification = input.required<NotificationInterface>();
  readonly timezone = input<string | null>(null);
  readonly opened = output<void>();
  readonly markRead = output<void>();

  protected readonly look = computed(() => notificationLook(this.notification().type));
  protected readonly unread = computed(() => this.notification().status === 'UNREAD');
  /** Web: date pipe 'MMM d, h:mm a' (e.g. "Dec 21, 3:30 PM"). */
  protected readonly time = computed(() => {
    const at = this.notification().createdAt;
    return `${formatInTimezone(at, 'MMM d', this.timezone())}, ${formatInTimezone(at, 'h:mm a', this.timezone())}`;
  });
}
