import { AwardableUser, NamedUser } from '../interfaces/awardable-user.interface';

/** Mentors and mentees in one list, mentors first when the same id appears twice. */
export function toAwardableUsers(mentors: NamedUser[], mentees: NamedUser[]): AwardableUser[] {
  const byId = new Map<string, AwardableUser>();
  for (const user of mentees) {
    byId.set(user.id, { ...pickName(user), role: 'mentee' });
  }
  for (const user of mentors) {
    byId.set(user.id, { ...pickName(user), role: 'mentor' });
  }
  return [...byId.values()].sort((a, b) => {
    const last = a.lastName.localeCompare(b.lastName, undefined, { sensitivity: 'base' });
    return last !== 0 ? last : a.firstName.localeCompare(b.firstName, undefined, { sensitivity: 'base' });
  });
}

function pickName(user: NamedUser): Omit<AwardableUser, 'role'> {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
  };
}
