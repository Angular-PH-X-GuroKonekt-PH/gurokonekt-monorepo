import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BadgeHex } from '@gurokonekt/ui';
import { ToastService } from '../../../../shared/services/toast.service';
import { AwardBadgeModal } from '../../components/modals/award-badge-modal/award-badge-modal';
import { AwardableUser } from '../../interfaces/awardable-user.interface';
import { SpecialBadge } from '../../interfaces/special-badge.interface';
import { SpecialBadgesService } from '../../services/special-badges.service';
import { readErrorMessage } from '../../utils/read-error-message.util';

@Component({
  selector: 'app-special-badges-page',
  imports: [BadgeHex, AwardBadgeModal],
  templateUrl: './special-badges.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecialBadgesPage implements OnInit {
  private readonly badgesService = inject(SpecialBadgesService);
  private readonly toast = inject(ToastService);

  protected readonly badges = signal<SpecialBadge[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);

  protected readonly badgeToAward = signal<SpecialBadge | null>(null);
  protected readonly awarding = signal(false);
  protected readonly awardError = signal<string | null>(null);

  ngOnInit(): void {
    void this.loadBadges();
  }

  protected rarityLabel(rarity: string): string {
    const label = rarity.toLowerCase();
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  protected openAward(badge: SpecialBadge): void {
    if (!badge.active || this.awarding()) return;
    this.badgeToAward.set(badge);
    this.awardError.set(null);
  }

  protected closeAward(): void {
    if (this.awarding()) return;
    this.badgeToAward.set(null);
  }

  protected async confirmAward(user: AwardableUser): Promise<void> {
    const badge = this.badgeToAward();
    if (!badge || this.awarding()) return;

    this.awarding.set(true);
    this.awardError.set(null);

    try {
      const awarded = await firstValueFrom(this.badgesService.award(badge.id, user.id));
      this.badges.update((rows) =>
        rows.map((row) =>
          row.id === badge.id ? { ...row, unlockedCount: row.unlockedCount + 1 } : row,
        ),
      );
      const when = awarded.unlockedAt
        ? new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
          }).format(new Date(awarded.unlockedAt))
        : '';
      const who = `${user.firstName} ${user.lastName}`.trim();
      this.toast.success(
        when
          ? `${badge.name} was awarded to ${who} on ${when}.`
          : `${badge.name} was awarded to ${who}.`,
        'Badge awarded',
      );
      this.badgeToAward.set(null);
    } catch (error: unknown) {
      this.awardError.set(readErrorMessage(error, 'The badge could not be awarded.'));
    } finally {
      this.awarding.set(false);
    }
  }

  private async loadBadges(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);

    try {
      this.badges.set(await firstValueFrom(this.badgesService.listSpecial()));
    } catch (error: unknown) {
      this.badges.set([]);
      this.loadError.set(readErrorMessage(error, 'Special badges could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }
}
