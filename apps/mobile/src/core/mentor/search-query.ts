/** Web mentor-search filters (Rating omitted: the API ignores minRating). */
export interface MentorSearchFilters {
  name?: string | null;
  expertise: string[];
  skills: string[];
  availabilityDay: string[];
  language?: string | null;
  minYearsExperience?: number | null;
  maxYearsExperience?: number | null;
}

export const EMPTY_FILTERS: MentorSearchFilters = { expertise: [], skills: [], availabilityDay: [] };

/** Query params exactly as the web sends them: comma-joined lists, blanks dropped. */
export function searchQuery(filters: MentorSearchFilters, page: number, limit: number): Record<string, string | number | undefined> {
  const join = (values: string[]) => (values.length ? values.join(',') : undefined);
  return {
    page,
    limit,
    name: filters.name?.trim() || undefined,
    skills: join(filters.skills),
    expertise: join(filters.expertise),
    availabilityDay: join(filters.availabilityDay),
    language: filters.language || undefined,
    minYearsExperience: filters.minYearsExperience ?? undefined,
    maxYearsExperience: filters.maxYearsExperience ?? undefined,
  };
}

