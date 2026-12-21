import type { AdminBadgeInterface } from '@gurokonekt/models/interfaces/badge/badge.model';

export type SpecialBadge = AdminBadgeInterface;

export interface AwardedSpecialBadge {
  id: string;
  userId: string;
  badgeId: string;
  unlocked: boolean;
  unlockedAt: string;
  awardedById: string | null;
}
