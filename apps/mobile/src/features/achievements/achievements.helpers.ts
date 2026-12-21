/** Copied from apps/web/src/app/core/profile/achievements.helpers.ts (pure functions). */
import type { UserBadgeInterface } from '@gurokonekt/models/interfaces/badge/badge.model';

/** Matches the API limit on PUT /badges/me/featured. */
export const MAX_FEATURED_BADGES = 3;

export function progressPercent(progress: number, target: number): number {
  if (target <= 0) {
    return 0;
  }

  return Math.min(100, Math.round((Math.max(progress, 0) / target) * 100));
}

export function rarityLabel(rarity: string): string {
  switch (rarity) {
    case 'COMMON':
      return 'Common';
    case 'UNCOMMON':
      return 'Uncommon';
    case 'RARE':
      return 'Rare';
    case 'EPIC':
      return 'Epic';
    case 'LEGENDARY':
      return 'Legendary';
    default:
      return rarity;
  }
}

export function rarityChipClass(rarity: string): string {
  switch (rarity) {
    case 'UNCOMMON':
      return 'bg-emerald-100 text-emerald-800';
    case 'RARE':
      return 'bg-blue-100 text-blue-800';
    case 'EPIC':
      return 'bg-violet-100 text-violet-800';
    case 'LEGENDARY':
      return 'bg-amber-100 text-amber-900';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

/** Icon tile behind a badge, matched to its rarity. */
export function rarityMedallionClass(rarity: string): string {
  switch (rarity) {
    case 'UNCOMMON':
      return 'bg-emerald-100 text-emerald-600';
    case 'RARE':
      return 'bg-blue-100 text-blue-600';
    case 'EPIC':
      return 'bg-violet-100 text-violet-600';
    case 'LEGENDARY':
      return 'bg-amber-100 text-amber-600';
    default:
      return 'bg-slate-100 text-slate-500';
  }
}

/**
 * Featured badge ids after the user features or unfeatures one.
 * Returns null when featuring another badge would pass the limit.
 */
export function featuredIdsAfterToggle(
  badges: Pick<UserBadgeInterface, 'badgeId' | 'featured'>[],
  badgeId: string,
  feature: boolean,
): string[] | null {
  const current = badges.filter((badge) => badge.featured).map((badge) => badge.badgeId);

  if (!feature) {
    return current.filter((id) => id !== badgeId);
  }

  if (current.includes(badgeId)) {
    return current;
  }

  if (current.length >= MAX_FEATURED_BADGES) {
    return null;
  }

  return [...current, badgeId];
}
