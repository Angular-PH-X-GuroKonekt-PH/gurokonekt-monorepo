/**
 * Port of apps/web/src/app/shared/utils/jwt.util.ts. Reading `exp` locally lets
 * the app refresh before sending a token that is about to fail. An unreadable
 * token is never reported as expired: only the API can judge it.
 */
const DEFAULT_CLOCK_SKEW_MS = 30_000;
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64url → UTF-8 string, without relying on atob (not on every runtime). */
function decodeBase64Url(segment: string): string {
  const input = segment.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of input) {
    const value = BASE64.indexOf(char);
    if (value < 0) throw new Error('Invalid base64');
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return decodeURIComponent(bytes.map((b) => `%${b.toString(16).padStart(2, '0')}`).join(''));
}

/** Expiry as epoch milliseconds, or `null` if the token carries no numeric `exp`. */
export function getTokenExpiry(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(decodeBase64Url(parts[1])) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string, skewMs: number = DEFAULT_CLOCK_SKEW_MS): boolean {
  const expiresAt = getTokenExpiry(token);
  return expiresAt !== null && Date.now() + skewMs >= expiresAt;
}
