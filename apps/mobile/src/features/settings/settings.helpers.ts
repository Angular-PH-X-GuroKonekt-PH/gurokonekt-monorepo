/**
 * Pure rules behind the Settings screens, ported from the web settings pages
 * (profile-overview-section, profile-edit-section, passkeys-section).
 */

/** Web mapRoleLabel: unknown roles read as "Mentee". */
export function roleLabel(role?: string | null): string {
  const value = (role ?? '').toLowerCase().trim();
  if (value === 'mentor') return 'Mentor';
  if (value === 'admin') return 'Admin';
  return 'Mentee';
}

/** Web mapStatusLabel: a missing status counts as active. */
export function statusLabel(status?: string | null): 'Active' | 'Inactive' | 'Rejected' | 'Pending' {
  const value = (status || 'active').toLowerCase().trim();
  if (value === 'active' || value === 'approved') return 'Active';
  if (value === 'inactive') return 'Inactive';
  if (value === 'rejected') return 'Rejected';
  return 'Pending';
}

/** Up to two initials, "?" without a name. */
export function initials(fullName: string): string {
  const parts = fullName.trim().split(' ').filter(Boolean);
  if (!parts.length) return '?';
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/** Web isSynced: backed-up or multi-device passkeys sync across devices. */
export function isPasskeySynced(passkey: { backedUp: boolean; deviceType: string }): boolean {
  return passkey.backedUp || passkey.deviceType === 'multiDevice';
}

/** Web edit form patterns. */
export const PHONE_PATTERN = /^[+]?\d{9,15}$/;
export const LINKEDIN_PATTERN = /^https:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9-]+\/?$/;

export interface ProfileEditCommon {
  bio: string;
  phoneNumber: string;
  country: string;
  timezone: string;
  language: string;
}

export interface MenteeEditData extends ProfileEditCommon {
  learningGoals: string[];
  areasOfInterest: string[];
  preferredSessionType: string[];
}

export interface MentorEditData extends ProfileEditCommon {
  yearsOfExperience: number | null;
  linkedInUrl: string;
  areasOfExpertise: string[];
  skills: string[];
}

type Fields = Array<[string, string]>;

/**
 * Multipart fields for PATCH /user/{id}/profile, as the web ProfileService
 * sends them from Edit Profile: plain values only when non-empty, arrays as
 * repeated `key[]` (trimmed, blanks dropped), no availability.
 */
export function menteeEditFields(userId: string, data: MenteeEditData): Fields {
  const fields = commonFields(data);
  appendArray(fields, 'learningGoals', data.learningGoals);
  appendArray(fields, 'areasOfInterest', data.areasOfInterest);
  appendArray(fields, 'preferredSessionType', data.preferredSessionType);
  fields.push(['updatedById', userId]);
  return fields;
}

/** Mentor variant: years as a string, LinkedIn always sent (empty clears it). */
export function mentorEditFields(userId: string, data: MentorEditData): Fields {
  const fields = commonFields(data);
  if (data.yearsOfExperience !== null && data.yearsOfExperience !== undefined) {
    fields.push(['yearsOfExperience', String(data.yearsOfExperience)]);
  }
  appendArray(fields, 'areasOfExpertise', data.areasOfExpertise);
  appendArray(fields, 'skills', data.skills);
  fields.push(['linkedInUrl', data.linkedInUrl.trim()], ['updatedById', userId]);
  return fields;
}

function commonFields(data: ProfileEditCommon): Fields {
  const fields: Fields = [];
  for (const key of ['bio', 'phoneNumber', 'country', 'language', 'timezone'] as const) {
    const value = data[key]?.trim();
    if (value) fields.push([key, value]);
  }
  return fields;
}

function appendArray(fields: Fields, key: string, values: string[]): void {
  for (const value of values.map((v) => v.trim()).filter(Boolean)) fields.push([`${key}[]`, value]);
}
