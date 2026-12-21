/**
 * Port of apps/web/src/app/shared/utils/profile-completion.util.ts.
 * Strict `=== false`: an unknown flag never forces setup, and admins never need it.
 */
export const normalizeRole = (role?: string): string => role?.toLowerCase().trim() ?? '';

export const requiresProfileSetup = (
  role?: string,
  isProfileComplete?: boolean,
  isMentorProfileComplete?: boolean,
): boolean => {
  const normalizedRole = normalizeRole(role);
  if (normalizedRole === 'mentor') return isMentorProfileComplete === false;
  return normalizedRole === 'mentee' && isProfileComplete === false;
};
