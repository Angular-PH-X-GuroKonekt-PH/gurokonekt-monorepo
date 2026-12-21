import { Injectable, computed, inject, signal } from '@angular/core';
import type { UserAvailabilityInterface } from '@gurokonekt/models/interfaces/user/user.model';
import { API_ENDPOINTS, ApiClient, ApiResponse } from '../api/api-client';
import { AuthSessionStore } from '../auth/auth-session';
import { getDeviceTimezone } from '../device/device-timezone';

export const FALLBACK_AVATAR = '~/assets/no_profile_avatar.png';

type AvatarAttachmentLike = { publicUrl?: string | null };

/** The parts of GET /user/{id}/profile the app shows. */
export interface UserProfile {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  timezone?: string | null;
  role?: string;
  status?: string;
  fullName?: string;
  phoneNumber?: string | null;
  country?: string | null;
  language?: string | null;
  avatarAttachments?: AvatarAttachmentLike[] | AvatarAttachmentLike | null;
  user?: {
    avatarAttachments?: AvatarAttachmentLike[] | AvatarAttachmentLike | null;
    phoneNumber?: string | null;
    country?: string | null;
    timezone?: string | null;
    language?: string | null;
  };
  menteeProfile?: {
    bio?: string | null;
    learningGoals?: string[] | null;
    areasOfInterest?: string[] | null;
    preferredSessionType?: string[] | string | null;
  } | null;
  mentorProfile?: {
    bio?: string | null;
    yearsOfExperience?: number | null;
    linkedInUrl?: string | null;
    skills?: string[] | null;
    areasOfExpertise?: string[] | null;
    availability?: UserAvailabilityInterface[] | null;
  } | null;
}

/** Port of the web resolveAvatarPublicUrl: the last attachment wins (legacy uploads). */
export function resolveAvatarUrl(
  profile: { avatarAttachments?: AvatarAttachmentLike[] | AvatarAttachmentLike | null; user?: UserProfile['user'] } | null | undefined,
  fallback = FALLBACK_AVATAR,
): string {
  const normalize = (value: AvatarAttachmentLike[] | AvatarAttachmentLike | null | undefined) =>
    !value ? null : Array.isArray(value) ? value : [value];
  const attachments = normalize(profile?.avatarAttachments) ?? normalize(profile?.user?.avatarAttachments);
  const url = attachments?.[attachments.length - 1]?.publicUrl;
  return url?.trim() || fallback;
}

/** The signed-in user's profile, used by the header, Profile tab and dashboards. */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly api = inject(ApiClient);
  private readonly sessionStore = inject(AuthSessionStore);
  private readonly cached = signal<UserProfile | null>(null);

  /** The loaded profile, only while it belongs to the signed-in user. */
  readonly profile = computed(() => {
    const profile = this.cached();
    return profile && profile.id === this.sessionStore.session()?.user.id ? profile : null;
  });
  readonly avatarUrl = computed(() => resolveAvatarUrl(this.profile()));
  /** Web displayTimezone without the device override: profile timezone, else the device's. */
  readonly timezone = computed(() => this.profile()?.timezone || null);
  /** The zone booking times are shown and entered in (profile, else device). */
  readonly displayTimezone = computed(() => this.timezone() || getDeviceTimezone());

  async load(): Promise<UserProfile | null> {
    const userId = this.sessionStore.session()?.user.id;
    if (!userId) return null;
    try {
      const result = await this.api.get<ApiResponse<UserProfile>>(API_ENDPOINTS.user.profile(userId), { auth: true });
      // Keyed by the session's user id (the payload's own id may be a profile id).
      const profile = { ...result.data, id: userId };
      this.cached.set(profile);
      return profile;
    } catch {
      return null;
    }
  }

  /** Loads once per user; call load() to force a refetch (e.g. after profile setup). */
  async ensureLoaded(): Promise<UserProfile | null> {
    return this.profile() ?? this.load();
  }
}
