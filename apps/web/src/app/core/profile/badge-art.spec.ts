import { describe, expect, it } from 'vitest';
import { BADGE_DEFINITIONS } from '@gurokonekt/models/interfaces/badge/badge.model';

import { badgeArtFor } from '@gurokonekt/ui';

describe('badge art', () => {
  it('has a colored hex and a symbol for every badge', () => {
    for (const badge of BADGE_DEFINITIONS) {
      const art = badgeArtFor(badge.code);
      expect(art.from).toMatch(/^#/);
      expect(art.to).toMatch(/^#/);
      expect(art.marks.length).toBeGreaterThan(0);
    }
  });
});
