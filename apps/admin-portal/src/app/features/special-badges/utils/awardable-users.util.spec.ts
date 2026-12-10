import { describe, expect, it } from 'vitest';
import { toAwardableUsers } from './awardable-users.util';

describe('toAwardableUsers', () => {
  it('merges mentors and mentees and sorts by last name', () => {
    const users = toAwardableUsers(
      [{ id: 'm-1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }],
      [{ id: 'e-1', firstName: 'Grace', lastName: 'Hopper', email: 'grace@example.com' }],
    );

    expect(users.map((user) => user.role)).toEqual(['mentee', 'mentor']);
    expect(users.map((user) => user.lastName)).toEqual(['Hopper', 'Lovelace']);
  });

  it('keeps the mentor row when the same id is returned twice', () => {
    const shared = { id: 'same', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' };
    const users = toAwardableUsers([shared], [shared]);
    expect(users).toEqual([{ ...shared, role: 'mentor' }]);
  });
});
