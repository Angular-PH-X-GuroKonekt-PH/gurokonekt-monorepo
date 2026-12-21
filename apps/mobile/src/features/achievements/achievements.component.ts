import { Component, NO_ERRORS_SCHEMA, OnInit, computed, inject, input, signal } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { BadgeCategory, UserAchievementsInterface, UserBadgeInterface } from '@gurokonekt/models/interfaces/badge/badge.model';
import { API_ENDPOINTS, ApiClient, ApiResponse, isApiError } from '../../core/api/api-client';
import { AuthSessionStore } from '../../core/auth/auth-session';
import { formatInTimezone } from '../../core/device/date-format';
import { ProfileService } from '../../core/profile/profile.service';
import { BadgeHexComponent } from '../../shared/ui/badge-hex.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { ToastService } from '../../shared/ui/toast.service';
import { MAX_FEATURED_BADGES, featuredIdsAfterToggle, progressPercent, rarityChipClass, rarityLabel } from './achievements.helpers';

/** Mirrors apps/web/src/app/core/profile/components/achievements-section (dashboard, non-embedded). */
@Component({
  selector: 'gk-achievements',
  imports: [NativeScriptCommonModule, BadgeHexComponent, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './achievements.component.html',
  styleUrls: ['./achievements.component.css'],
})
export class AchievementsComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly profile = inject(ProfileService);
  private readonly toast = inject(ToastService);

  /** Settings page variant (web [embedded]="true"). */
  readonly embedded = input(false);

  protected readonly achievements = signal<UserAchievementsInterface | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly isUpdating = signal(false);
  protected readonly placeholders = [1, 2, 3, 4];
  protected readonly Special = BadgeCategory.Special;
  protected readonly maxFeatured = MAX_FEATURED_BADGES;

  protected readonly featured = computed(() => this.achievements()?.featured ?? []);
  protected readonly inProgress = computed(() => (this.achievements()?.badges ?? []).filter((b) => !b.unlocked));
  protected readonly unlocked = computed(() => (this.achievements()?.badges ?? []).filter((b) => b.unlocked));
  protected readonly unlockPercent = computed(() => {
    const current = this.achievements();
    return current ? progressPercent(current.unlockedCount, current.totalCount) : 0;
  });

  private readonly role = computed(() => this.sessionStore.session()?.user.role?.toLowerCase());
  protected readonly intro = computed(() => {
    if (this.role() === 'mentor') {
      return 'Completed sessions, five-star reviews, weekly streaks, and the mentees you have worked with update these badges.';
    }
    if (this.role() === 'mentee') {
      return 'Completed sessions, weekly streaks, and the mentors you have worked with update these badges.';
    }
    return 'Badges you have earned, and your progress toward the ones still locked.';
  });
  protected readonly featureHint = computed(() =>
    this.role() === 'mentor'
      ? `Choose up to ${MAX_FEATURED_BADGES} unlocked badges to show on your public profile.`
      : `Choose up to ${MAX_FEATURED_BADGES} unlocked badges to feature.`,
  );

  protected readonly rarityLabel = rarityLabel;
  protected readonly rarityChipClass = rarityChipClass;
  protected readonly progressPercent = (badge: UserBadgeInterface) => progressPercent(badge.progress, badge.target);

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.isLoading.set(true);
    this.loadFailed.set(false);
    try {
      const result = await this.api.get<ApiResponse<UserAchievementsInterface>>(API_ENDPOINTS.badges.me, { auth: true });
      this.achievements.set(result.data);
    } catch {
      this.loadFailed.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  protected unlockedOn(badge: UserBadgeInterface): string {
    return badge.unlockedAt ? `Unlocked ${formatInTimezone(badge.unlockedAt, 'MMMM d, yyyy', this.profile.timezone())}` : '';
  }

  protected featureDisabled(badge: UserBadgeInterface): boolean {
    return this.isUpdating() || (!badge.featured && this.featured().length >= MAX_FEATURED_BADGES);
  }

  protected async toggleFeatured(badge: UserBadgeInterface): Promise<void> {
    const current = this.achievements();
    if (!current || !badge.unlocked || this.isUpdating()) return;

    const badgeIds = featuredIdsAfterToggle(current.badges, badge.badgeId, !badge.featured);
    if (!badgeIds) {
      this.toast.error(`You can feature up to ${MAX_FEATURED_BADGES} badges. Remove one to feature another.`, 'Featured badges');
      return;
    }

    this.isUpdating.set(true);
    try {
      const result = await this.api.putJson<ApiResponse<UserAchievementsInterface>>(
        API_ENDPOINTS.badges.featured,
        { badgeIds },
        { auth: true },
      );
      this.achievements.set(result.data);
      this.toast.success(badge.featured ? 'Removed from your featured badges.' : 'This badge is now featured.', 'Featured badges');
    } catch (error) {
      const message =
        isApiError(error) && error.serverMessage
          ? error.serverMessage
          : 'Unable to update your featured badges. Please try again.';
      this.toast.error(message, 'Featured badges');
    } finally {
      this.isUpdating.set(false);
    }
  }
}
