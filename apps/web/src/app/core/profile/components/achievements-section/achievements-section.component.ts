import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Store } from '@ngxs/store';
import { firstValueFrom } from 'rxjs';
import {
  BadgeCategory,
  type UserAchievementsInterface,
  type UserBadgeInterface,
} from '@gurokonekt/models/interfaces/badge/badge.model';
import { UserRole } from '@gurokonekt/models/interfaces/user/user.model';

import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { BadgeHex } from '@gurokonekt/ui';
import { ToastService } from '../../../../shared/services/toast.service';
import { AuthSelectors } from '../../../auth/store/auth.selectors';
import {
  featuredIdsAfterToggle,
  MAX_FEATURED_BADGES,
  progressPercent as progressPercentOf,
  rarityChipClass as rarityChipClassOf,
  rarityLabel as rarityLabelOf,
} from '../../achievements.helpers';
import { BadgesService } from '../../badges.service';

@Component({
  selector: 'app-achievements-section',
  imports: [DatePipe, NgTemplateOutlet, IconComponent, BadgeHex],
  templateUrl: './achievements-section.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class AchievementsSectionComponent implements OnInit {
  private readonly badgesService = inject(BadgesService);
  private readonly toastService = inject(ToastService);
  private readonly store = inject(Store);

  private readonly user = this.store.selectSignal(AuthSelectors.user);

  /** Settings already provides the panel, so the section drops its own card. */
  readonly embedded = input(false);

  protected readonly BadgeCategory = BadgeCategory;
  protected readonly maxFeatured = MAX_FEATURED_BADGES;
  protected readonly achievements = signal<UserAchievementsInterface | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly loadFailed = signal(false);
  protected readonly isUpdating = signal(false);

  protected readonly featured = computed(() => this.achievements()?.featured ?? []);
  protected readonly inProgress = computed(() =>
    (this.achievements()?.badges ?? []).filter((badge) => !badge.unlocked),
  );
  protected readonly unlocked = computed(() =>
    (this.achievements()?.badges ?? []).filter((badge) => badge.unlocked),
  );
  protected readonly unlockPercent = computed(() => {
    const current = this.achievements();
    if (!current) {
      return 0;
    }

    return progressPercentOf(current.unlockedCount, current.totalCount);
  });
  protected readonly placeholders = [1, 2, 3, 4];
  protected readonly shellClass = computed(() =>
    this.embedded()
      ? 'block'
      : 'overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.06)]',
  );
  protected readonly headerClass = computed(() =>
    this.embedded()
      ? 'flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between'
      : 'flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6',
  );
  protected readonly bodyClass = computed(() =>
    this.embedded() ? 'space-y-8 pt-5' : 'space-y-8 px-5 py-5 sm:px-6',
  );
  protected readonly titleClass = computed(() =>
    this.embedded()
      ? 'text-2xl font-bold tracking-tight text-slate-900'
      : 'text-lg font-bold text-blue-950',
  );

  protected readonly intro = computed(() => {
    if (this.user()?.role === UserRole.Mentor) {
      return 'Completed sessions, five-star reviews, weekly streaks, and the mentees you have worked with update these badges.';
    }

    if (this.user()?.role === UserRole.Mentee) {
      return 'Completed sessions, weekly streaks, and the mentors you have worked with update these badges.';
    }

    return 'Badges you have earned, and your progress toward the ones still locked.';
  });

  protected readonly featureHint = computed(() =>
    this.user()?.role === UserRole.Mentor
      ? `Choose up to ${MAX_FEATURED_BADGES} unlocked badges to show on your public profile.`
      : `Choose up to ${MAX_FEATURED_BADGES} unlocked badges to feature.`,
  );

  protected readonly progressPercent = (badge: UserBadgeInterface): number =>
    progressPercentOf(badge.progress, badge.target);

  protected readonly rarityLabel = rarityLabelOf;
  protected readonly rarityChipClass = rarityChipClassOf;

  ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.isLoading.set(true);
    this.loadFailed.set(false);

    try {
      this.achievements.set(await firstValueFrom(this.badgesService.getMine()));
    } catch {
      this.achievements.set(null);
      this.loadFailed.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }

  protected async toggleFeatured(badge: UserBadgeInterface): Promise<void> {
    const current = this.achievements();
    if (!current || !badge.unlocked || this.isUpdating()) {
      return;
    }

    const badgeIds = featuredIdsAfterToggle(current.badges, badge.badgeId, !badge.featured);
    if (!badgeIds) {
      this.toastService.error(
        `You can feature up to ${MAX_FEATURED_BADGES} badges. Remove one to feature another.`,
        'Featured badges',
      );
      return;
    }

    this.isUpdating.set(true);

    try {
      this.achievements.set(await firstValueFrom(this.badgesService.setFeatured(badgeIds)));
      this.toastService.success(
        badge.featured ? 'Removed from your featured badges.' : 'This badge is now featured.',
        'Featured badges',
      );
    } catch (error: unknown) {
      const message =
        typeof error === 'object' && error !== null && 'message' in error
          ? String(error.message)
          : 'Unable to update your featured badges. Please try again.';
      this.toastService.error(message, 'Featured badges');
    } finally {
      this.isUpdating.set(false);
    }
  }

  protected featureDisabled(badge: UserBadgeInterface): boolean {
    return this.isUpdating() || (!badge.featured && this.featured().length >= MAX_FEATURED_BADGES);
  }

  protected featureButtonClass(badge: UserBadgeInterface): string {
    const base =
      'mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-orange-300 disabled:cursor-not-allowed disabled:opacity-50';
    return badge.featured
      ? `${base} bg-orange-100 text-orange-800 hover:bg-orange-200`
      : `${base} bg-orange-500 text-white hover:bg-orange-600`;
  }
}
