/** App path only. Drops external, protocol-relative, and login URLs. */
export function safeReturnUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const path = value.trim();
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || path.includes('://')) {
    return null;
  }
  if (path === '/login' || path.startsWith('/login?') || path.startsWith('/login/')) {
    return null;
  }
  return path;
}
