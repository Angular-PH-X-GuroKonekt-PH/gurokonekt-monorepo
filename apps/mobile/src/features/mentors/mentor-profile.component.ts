import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { Page, Utils } from '@nativescript/core';
import { getCountryDisplayName } from '@gurokonekt/utils';
import { BadgeCategory } from '@gurokonekt/models/interfaces/badge/badge.model';
import type { ReviewInterface, ReviewListResponseInterface } from '@gurokonekt/models/interfaces/review/review.model';
import type { MentorProfileDetailInterface } from '@gurokonekt/models/interfaces/search/search.model';
import { formatInTimezone } from '../../core/device/date-format';
import { ScreenService } from '../../core/layout/screen.service';
import { MentorSearchService } from '../../core/mentor/mentor-search.service';
import { FALLBACK_AVATAR, ProfileService } from '../../core/profile/profile.service';
import { EMPTY_REVIEW_LIST, ReviewService } from '../../core/review/review.service';
import { BadgeHexComponent } from '../../shared/ui/badge-hex.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { rarityChipClass, rarityLabel } from '../achievements/achievements.helpers';
import { availabilityList, languageLabel } from './mentor-display';
import { capitalize, formatAvailabilityForViewer } from './mentor-time.util';
import { nativeZoneOps } from '../../core/device/zoned-time';

const PREVIEW_LIMIT = 5;

/** Mirrors apps/web/src/app/features/mentee/pages/mentee-mentor-profile-page. */
@Component({
  selector: 'gk-mentor-profile',
  imports: [NativeScriptCommonModule, IconComponent, BadgeHexComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './mentor-profile.component.html',
  styleUrls: ['./mentor-profile.component.css'],
})
export class MentorProfileComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(RouterExtensions);
  private readonly mentors = inject(MentorSearchService);
  private readonly reviewService = inject(ReviewService);
  private readonly viewer = inject(ProfileService);
  protected readonly screen = inject(ScreenService);

  protected readonly mentorId = this.route.snapshot.paramMap.get('mentorId') ?? '';
  protected readonly mentor = signal<MentorProfileDetailInterface | null>(null);
  protected readonly loading = signal(true);
  protected readonly reviews = signal<ReviewListResponseInterface>(EMPTY_REVIEW_LIST);
  protected readonly tab = signal<'overview' | 'reviews'>('overview');
  protected readonly Special = BadgeCategory.Special;
  protected readonly rarityLabel = rarityLabel;
  protected readonly rarityChipClass = rarityChipClass;

  protected readonly fullName = computed(() => {
    const user = this.mentor()?.user;
    return user ? [user.firstName, user.lastName].filter(Boolean).join(' ') : 'Mentor';
  });
  protected readonly avatar = computed(() => this.mentor()?.user.avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR);
  protected readonly location = computed(() => {
    const user = this.mentor()?.user;
    if (!user) return '';
    const country = user.country ? getCountryDisplayName(user.country) : '';
    return [user.timezone, country].filter(Boolean).join(' ');
  });

  // Stats (web: completed sessions = review count)
  protected readonly averageRating = computed(() => this.reviews().averageRating ?? 0);
  protected readonly ratingCount = computed(() => this.reviews().ratingCount ?? 0);
  protected readonly experienceLabel = computed(() => {
    const years = this.mentor()?.yearsOfExperience ?? 0;
    return years ? `${years}+ ${years === 1 ? 'year' : 'years'}` : 'Not listed';
  });
  protected readonly languageLabel = computed(() => languageLabel(this.mentor()?.user.language, 'Language not listed'));

  protected readonly skills = computed(() => this.mentor()?.skills ?? []);
  /** Web: expertise minus anything already listed as a skill (case-insensitive). */
  protected readonly expertise = computed(() => {
    const skillSet = new Set(this.skills().map((s) => s.trim().toLowerCase()));
    return (this.mentor()?.areasOfExpertise ?? []).filter((e) => !skillSet.has(e.trim().toLowerCase()));
  });
  protected readonly previewLimit = PREVIEW_LIMIT;

  // Reviews summary
  protected readonly formattedAverage = computed(() => {
    const avg = this.reviews().averageRating;
    if (avg == null) return '0';
    return Number.isInteger(avg) ? String(avg) : avg.toFixed(1);
  });
  protected readonly filledStars = computed(() => Math.round(this.reviews().averageRating ?? 0));
  protected readonly reviewCountLabel = computed(() => {
    const count = this.ratingCount();
    return `${count} ${count === 1 ? 'Review' : 'Reviews'}`;
  });
  /** Web computes the bars from the loaded (≤5) reviews only. */
  protected readonly breakdown = computed(() => {
    const loaded = this.reviews().data;
    return [5, 4, 3, 2, 1].map((rating) => {
      const count = loaded.filter((r) => Math.round(r.rating) === rating).length;
      return { rating, percentage: loaded.length ? Math.round((count / loaded.length) * 100) : 0 };
    });
  });

  // Availability
  protected readonly displayTimezone = computed(() => this.viewer.displayTimezone());
  protected readonly availability = computed(() => {
    const mentor = this.mentor();
    if (!mentor) return [];
    const source = mentor.availabilityTimezone || mentor.user.timezone || 'UTC';
    return availabilityList(mentor.availability).map((entry) => ({
      day: capitalize(entry.day),
      chips: (entry.timeFrames ?? []).map((f) =>
        formatAvailabilityForViewer(entry.day, f.from, f.to, source, this.displayTimezone(), nativeZoneOps),
      ),
    }));
  });

  constructor() {
    inject(Page).actionBarHidden = true;
  }

  ngOnInit(): void {
    void this.viewer.ensureLoaded();
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    const [mentor, reviews] = await Promise.all([
      this.mentors.getMentor(this.mentorId),
      this.reviewService.listForMentor(this.mentorId),
    ]);
    this.mentor.set(mentor);
    this.reviews.set(reviews);
    this.loading.set(false);
  }

  protected back(): void {
    this.router.back();
  }

  protected openLinkedIn(): void {
    const url = this.mentor()?.linkedInUrl;
    if (url) Utils.openUrl(url);
  }

  protected bookSession(): void {
    this.router.navigate(['/mentor', this.mentorId, 'book']);
  }

  protected unlockedLabel(value: Date | string | null): string {
    return value ? `Unlocked ${formatInTimezone(value, 'MMMM d, yyyy', this.displayTimezone())}` : '';
  }

  protected reviewDate(review: ReviewInterface): string {
    return formatInTimezone(review.createdAt, 'MMM d, yyyy', this.displayTimezone());
  }

  protected reviewerName(review: ReviewInterface): string {
    return `${review.mentee?.firstName || 'Mentee'} ${review.mentee?.lastName || ''}`.trim();
  }

  protected reviewerInitials(review: ReviewInterface): string {
    return `${review.mentee?.firstName?.[0] || 'M'}${review.mentee?.lastName?.[0] || ''}`;
  }

  protected stars(count: number): number[] {
    return Array.from({ length: Math.max(0, Math.round(count)) }, (_, i) => i);
  }
}
