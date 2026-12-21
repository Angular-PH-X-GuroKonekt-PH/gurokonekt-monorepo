import { getTokenExpiry, isTokenExpired } from './jwt';
import { requiresProfileSetup } from './profile-completion';

const token = (payload: object) =>
  `x.${Buffer.from(JSON.stringify(payload)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')}.y`;

describe('requiresProfileSetup (ported from web)', () => {
  it('uses the role-specific flag with strict false', () => {
    expect(requiresProfileSetup('mentee', false, true)).toBe(true);
    expect(requiresProfileSetup('Mentee ', undefined, false)).toBe(false);
    expect(requiresProfileSetup('mentor', false, false)).toBe(true);
    expect(requiresProfileSetup('mentor', false, true)).toBe(false);
    expect(requiresProfileSetup('admin', false, false)).toBe(false);
  });
});

describe('jwt expiry', () => {
  it('reads exp in milliseconds', () => {
    expect(getTokenExpiry(token({ exp: 1_700_000_000 }))).toBe(1_700_000_000_000);
  });

  it('treats unreadable tokens as not expired', () => {
    expect(getTokenExpiry('not-a-jwt')).toBeNull();
    expect(isTokenExpired('not-a-jwt')).toBe(false);
  });

  it('is expired within the 30 s skew', () => {
    const now = Math.floor(Date.now() / 1000);
    expect(isTokenExpired(token({ exp: now + 10 }))).toBe(true);
    expect(isTokenExpired(token({ exp: now + 3600 }))).toBe(false);
  });
});
