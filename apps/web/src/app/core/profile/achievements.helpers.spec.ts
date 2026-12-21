import { describe, expect, it } from 'vitest';
import type { UserBadgeInterface } from '@gurokonekt/models/interfaces/badge/badge.model';

import {
  featuredIdsAfterToggle,
  MAX_FEATURED_BADGES,
  progressPercent,
  rarityLabel,
  rarityMedallionClass,
} from './achievements.helpers';

const badge = (badgeId: string, featured = false): Pick<UserBadgeInterface, 'badgeId' | 'featured'> => ({
  badgeId,
  featured,
});

describe('achievement helpers', () => {
  it('caps progress at the target', () => {
    expect(progressPercent(3, 5)).toBe(60);
    expect(progressPercent(5, 5)).toBe(100);
    expect(progressPercent(9, 5)).toBe(100);
    expect(progressPercent(1, 0)).toBe(0);
  });

  it('labels rarity for display', () => {
    expect(rarityLabel('LEGENDARY')).toBe('Legendary');
    expect(rarityLabel('UNCOMMON')).toBe('Uncommon');
    expect(rarityMedallionClass('LEGENDARY')).toContain('bg-amber-100');
    expect(rarityMedallionClass('COMMON')).toContain('bg-slate-100');
  });

  it('features an unlocked badge until the limit, and can remove it', () => {
    const badges = [badge('a'), badge('b', true)];

    expect(featuredIdsAfterToggle(badges, 'a', true)).toEqual(['b', 'a']);
    expect(featuredIdsAfterToggle(badges, 'b', false)).toEqual([]);
  });

  it('refuses a fourth featured badge', () => {
    const badges = Array.from({ length: MAX_FEATURED_BADGES }, (_, index) =>
      badge(`badge-${index}`, true),
    );

    expect(featuredIdsAfterToggle(badges, 'extra', true)).toBeNull();
  });
});
