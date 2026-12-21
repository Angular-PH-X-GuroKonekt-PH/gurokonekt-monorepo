import { Component, NO_ERRORS_SCHEMA, computed, input, output } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import type { BookingCardInterface } from '@gurokonekt/models/interfaces/booking/booking.model';
import type { MentorProfileSearch, MentorSearchItemInterface } from '@gurokonekt/models/interfaces/search/search.model';
import type { UserAvailabilityInterface } from '@gurokonekt/models/interfaces/user/user.model';
import { formatDate, formatTime } from '../../core/device/date-format';
import { FALLBACK_AVATAR } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { SessionBadgeComponent } from '../../shared/ui/session-badge.component';
import { languageLabel } from '../mentors/mentor-display';

/** Web greeting-card: dark gradient hero, "Find a Mentor" CTA (logo only on wide screens). */
@Component({
  selector: 'gk-greeting-card',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout columns="*, auto" rows="auto" class="hero">
      <StackLayout col="0">
        <Label text="GUROKONEKT" class="hero-pill" horizontalAlignment="left"></Label>
        <Label [text]="'Welcome back, ' + name() + '!'" class="hero-title mt-6" textWrap="true"></Label>
        @if (wide()) {
          <Label text="Grow Faster With Professional Mentorship" class="hero-sub mt-2" textWrap="true"></Label>
        }
        <GridLayout columns="auto, auto" rows="auto" class="hero-cta mt-6" horizontalAlignment="left" (tap)="findMentor.emit()">
          <Label col="0" text="Find a Mentor" class="hero-cta-text" verticalAlignment="center"></Label>
          <GridLayout col="1" width="32" height="32" class="hero-cta-icon ml-3">
            <SVGView [src]="searchIcon" width="16" height="16"></SVGView>
          </GridLayout>
        </GridLayout>
      </StackLayout>
      @if (wide()) {
        <Image col="1" src="~/assets/logos/logo.png" width="132" height="132" opacity="0.7" stretch="aspectFit" verticalAlignment="center"></Image>
      }
    </GridLayout>
  `,
  styles: [
    `
      .hero {
        border-radius: 32;
        padding: 24;
        background: linear-gradient(to bottom right, #020617, #172554, #312e81);
      }
      .hero-pill {
        border-radius: 999;
        background-color: rgba(255, 255, 255, 0.12);
        color: rgba(255, 255, 255, 0.85);
        font-size: 12;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        letter-spacing: 0.18;
        padding: 8 16;
      }
      .hero-title {
        color: #ffffff;
        font-size: 28;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
      }
      .hero-sub {
        color: rgba(255, 255, 255, 0.75);
        font-size: 16;
      }
      .hero-cta {
        border-radius: 8;
        padding: 8 20;
        background: linear-gradient(to right, #f97316, #fb923c, #fbbf24);
      }
      .hero-cta-text {
        color: #ffffff;
        font-size: 14;
        font-family: 'Inter-Medium', 'Inter';
        font-weight: 500;
      }
      .hero-cta-icon {
        border-radius: 16;
        background-color: #ffffff;
      }
    `,
  ],
})
export class GreetingCardComponent {
  readonly name = input.required<string>();
  readonly wide = input(false);
  readonly findMentor = output<void>();

  protected readonly searchIcon =
    '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="#000"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>';
}

/** Web mentee-dashboard-booking-widget (upcoming / history). */
@Component({
  selector: 'gk-booking-widget',
  imports: [NativeScriptCommonModule, IconComponent, SessionBadgeComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="widget bg-white">
      <GridLayout columns="*, auto" rows="auto" class="widget-header">
        <StackLayout col="0">
          <StackLayout orientation="horizontal">
            <Label [text]="title()" class="text-lg font-bold text-blue-950" verticalAlignment="center"></Label>
            <Label [text]="'' + totalCount()" class="count ml-2" verticalAlignment="center"></Label>
          </StackLayout>
          <Label [text]="subtitle()" class="mt-1 text-sm text-slate-500" textWrap="true"></Label>
        </StackLayout>
        <GridLayout col="1" columns="auto, auto" rows="auto" verticalAlignment="top" (tap)="viewAll.emit()">
          <Label col="0" text="View all" class="text-sm font-semibold text-orange-600" verticalAlignment="center"></Label>
          <gk-icon col="1" name="chevron-right" color="#EA580C" [size]="16"></gk-icon>
        </GridLayout>
      </GridLayout>

      <StackLayout class="px-5">
        @if (loading()) {
          @for (item of [1, 2, 3]; track item) {
            <GridLayout columns="auto, *, auto" rows="auto" class="row">
              <StackLayout col="0" width="44" height="44" class="skeleton-circle"></StackLayout>
              <StackLayout col="1" class="ml-3" verticalAlignment="center">
                <StackLayout height="14" width="40%" class="skeleton-bar" horizontalAlignment="left"></StackLayout>
                <StackLayout height="12" width="60%" class="skeleton-bar-light mt-2" horizontalAlignment="left"></StackLayout>
              </StackLayout>
              <StackLayout col="2" width="80" height="24" class="skeleton-pill" verticalAlignment="center"></StackLayout>
            </GridLayout>
          }
        } @else if (bookings().length > 0) {
          @for (booking of bookings(); track booking.id; let last = $last) {
            <GridLayout columns="auto, *, auto, auto" rows="auto" class="row" [class.row-divider]="!last" (tap)="viewDetails.emit(booking)">
              <Image col="0" [src]="avatarOf(booking)" width="44" height="44" class="avatar" stretch="aspectFill"></Image>
              <StackLayout col="1" class="ml-3" verticalAlignment="center">
                <Label [text]="mentorName(booking)" class="text-sm font-bold text-blue-950"></Label>
                <Label [text]="formatDate(booking.sessionDateTime, timezone()) + '  •  ' + formatTime(booking.sessionDateTime, timezone())" class="mt-1 text-xs text-slate-500"></Label>
              </StackLayout>
              <gk-session-badge col="2" [status]="booking.status" verticalAlignment="center"></gk-session-badge>
              <gk-icon col="3" name="chevron-right" color="#CBD5E1" [size]="16" class="ml-2"></gk-icon>
            </GridLayout>
          }
        } @else {
          <StackLayout class="py-10" horizontalAlignment="center">
            <GridLayout width="48" height="48" class="empty-icon" horizontalAlignment="center">
              <gk-icon [name]="mode() === 'upcoming' ? 'calendar-days' : 'clock'" color="#F97316" [size]="24"></gk-icon>
            </GridLayout>
            <Label [text]="emptyTitle()" class="mt-4 text-sm font-bold text-blue-950 text-center"></Label>
            <Label [text]="emptyMessage()" class="mt-1 text-xs text-slate-500 text-center" textWrap="true"></Label>
          </StackLayout>
        }
      </StackLayout>
    </StackLayout>
  `,
  styleUrls: ['./dashboard.css'],
})
export class BookingWidgetComponent {
  readonly mode = input.required<'upcoming' | 'history'>();
  readonly bookings = input.required<BookingCardInterface[]>();
  readonly totalCount = input(0);
  readonly loading = input(false);
  readonly timezone = input<string | null>(null);
  readonly viewAll = output<void>();
  readonly viewDetails = output<BookingCardInterface>();

  protected readonly formatDate = formatDate;
  protected readonly formatTime = formatTime;

  protected readonly title = computed(() => (this.mode() === 'upcoming' ? 'Upcoming Sessions' : 'Session History'));
  protected readonly subtitle = computed(() =>
    this.mode() === 'upcoming' ? 'Your next mentoring sessions at a glance.' : 'Your 5 most recently completed sessions.',
  );
  protected readonly emptyTitle = computed(() => (this.mode() === 'upcoming' ? 'No upcoming sessions' : 'No completed sessions yet'));
  protected readonly emptyMessage = computed(() =>
    this.mode() === 'upcoming'
      ? 'New booking requests and confirmed sessions will appear here.'
      : 'Completed mentoring sessions will appear here.',
  );

  protected avatarOf(booking: BookingCardInterface): string {
    return booking.mentor?.avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR;
  }

  protected mentorName(booking: BookingCardInterface): string {
    return booking.mentor ? `${booking.mentor.firstName} ${booking.mentor.lastName}` : 'Unknown Mentor';
  }
}

/** Web mentor-recommended-card. */
@Component({
  selector: 'gk-mentor-recommended-card',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    @if (mentor(); as m) {
      <StackLayout class="mentor-card bg-white" (tap)="open.emit(m)">
        <GridLayout columns="auto, *" rows="auto">
          <Image col="0" [src]="m.avatarAttachments[0]?.publicUrl || fallbackAvatar" width="64" height="64" class="mentor-avatar" stretch="aspectFill"></Image>
          <StackLayout col="1" class="ml-4">
            <Label [text]="fullName(m)" class="text-base font-bold text-blue-950"></Label>
            <Label [text]="profile()?.title || subtitle(m)" class="mt-1 text-sm font-medium text-slate-600"></Label>
            <Label [text]="profile()?.areasOfExpertise?.join(', ') || 'Expertise not listed'" class="mt-1 text-xs text-slate-400"></Label>
          </StackLayout>
        </GridLayout>

        <FlexboxLayout flexWrap="wrap" class="mt-4">
          @for (skill of (profile()?.skills ?? []).slice(0, 3); track skill) {
            <Label [text]="skill" class="skill-chip"></Label>
          }
          @if ((profile()?.skills?.length ?? 0) === 0) {
            <Label text="No skills listed" class="skill-chip-empty"></Label>
          }
        </FlexboxLayout>

        <Label [text]="profile()?.bio || 'No bio available yet.'" class="mt-3 text-sm text-slate-500" textWrap="true" maxLines="2"></Label>

        <GridLayout columns="*, *" rows="auto, auto" class="facts mt-4">
          <Label row="0" col="0" text="EXPERIENCE" class="fact-label"></Label>
          <Label row="0" col="1" text="LANGUAGE" class="fact-label"></Label>
          <Label row="1" col="0" [text]="profile()?.yearsOfExperience ? profile()?.yearsOfExperience + '+ years' : 'Not listed'" class="fact-value"></Label>
          <Label row="1" col="1" [text]="languageLabel(m.language)" class="fact-value"></Label>
        </GridLayout>

        <GridLayout columns="auto, *, auto, auto" rows="auto" class="mt-4">
          <gk-icon col="0" name="calendar-days" color="#047857" [size]="14"></gk-icon>
          <Label col="1" [text]="availabilityLabel(m)" class="text-xs font-semibold text-emerald-700 ml-1" verticalAlignment="center"></Label>
          <Label col="2" text="View Profile" class="text-sm font-semibold text-orange-600" verticalAlignment="center"></Label>
          <gk-icon col="3" name="chevron-right" color="#EA580C" [size]="16"></gk-icon>
        </GridLayout>
      </StackLayout>
    }
  `,
  styleUrls: ['./dashboard.css'],
})
export class MentorRecommendedCardComponent {
  readonly mentor = input<MentorSearchItemInterface | null>(null);
  readonly open = output<MentorSearchItemInterface>();
  protected readonly fallbackAvatar = FALLBACK_AVATAR;
  protected readonly languageLabel = languageLabel;

  protected readonly profile = computed<MentorProfileSearch | null>(() => this.mentor()?.mentorProfiles?.[0] ?? null);

  protected fullName(m: MentorSearchItemInterface): string {
    return [m.firstName, m.lastName, m.suffix].filter(Boolean).join(' ');
  }

  protected subtitle(m: MentorSearchItemInterface): string {
    const profile = m.mentorProfiles?.[0];
    return profile?.areasOfExpertise?.[0] || profile?.skills?.[0] || 'Mentor';
  }

  protected availabilityLabel(m: MentorSearchItemInterface): string {
    const raw = m.mentorProfiles?.[0]?.availability;
    const first = (Array.isArray(raw) ? (raw as UserAvailabilityInterface[]) : [])[0];
    if (!first?.day) return 'No schedule available yet';
    const day = first.day.charAt(0).toUpperCase() + first.day.slice(1);
    const frame = first.timeFrames?.[0];
    return frame ? `${day} - ${to12Hour(frame.from)}` : day;
  }
}

function to12Hour(time: string): string {
  const [hourStr, minute] = time.split(':');
  const hour = Number(hourStr);
  if (Number.isNaN(hour) || !minute) return time;
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
}
