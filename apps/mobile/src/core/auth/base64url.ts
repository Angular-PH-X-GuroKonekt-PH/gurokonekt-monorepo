/**
 * WebAuthn JSON carries binary values as unpadded base64url. iOS
 * AuthenticationServices takes and returns NSData, which converts to and from
 * standard (padded) base64, so passkeys only need these two conversions.
 */
export function base64UrlToBase64(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  return base64 + '='.repeat((4 - (base64.length % 4)) % 4);
}

export function base64ToBase64Url(value: string): string {
  return value.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
