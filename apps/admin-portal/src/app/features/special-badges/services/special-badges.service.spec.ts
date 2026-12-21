import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MenteeManagementService } from '../../mentee-management/services/mentee-management.service';
import { MentorManagementService } from '../../mentor-management/services/mentor-management.service';
import { SpecialBadgesService } from './special-badges.service';

describe('SpecialBadgesService', () => {
  let service: SpecialBadgesService;
  let http: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };
  let mentors: { getMentors: ReturnType<typeof vi.fn> };
  let mentees: { getMentees: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    http = { get: vi.fn(), post: vi.fn() };
    mentors = { getMentors: vi.fn() };
    mentees = { getMentees: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        SpecialBadgesService,
        { provide: HttpClient, useValue: http },
        { provide: MentorManagementService, useValue: mentors },
        { provide: MenteeManagementService, useValue: mentees },
      ],
    });
    service = TestBed.inject(SpecialBadgesService);
  });

  it('loads only special badges', () => {
    http.get.mockReturnValue(of({ status: 'success', data: [] }));
    let badges: unknown[] = [];
    service.listSpecial().subscribe((result) => {
      badges = result;
    });
    expect(http.get).toHaveBeenCalledWith(expect.stringContaining('/admin/badges'), {
      params: { category: 'SPECIAL' },
    });
    expect(badges).toEqual([]);
  });

  it('searches mentors and mentees together', () => {
    mentors.getMentors.mockReturnValue(
      of({
        status: 'success',
        data: { data: [{ id: 'm-1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }] },
      }),
    );
    mentees.getMentees.mockReturnValue(throwError(() => new Error('mentee search down')));

    let users: { id: string }[] = [];
    service.searchUsers('ada').subscribe((result) => {
      users = result;
    });

    expect(mentors.getMentors).toHaveBeenCalledWith({ search: 'ada', page: 1, limit: 8 });
    expect(mentees.getMentees).toHaveBeenCalledWith({ search: 'ada', page: 1, limit: 8 });
    expect(users.map((user) => user.id)).toEqual(['m-1']);
  });

  it('posts the selected user id to the award endpoint', () => {
    http.post.mockReturnValue(
      of({ status: 'success', data: { unlockedAt: '2026-12-05T00:00:00.000Z' } }),
    );
    let awarded: { unlockedAt?: string } | undefined;
    service.award('badge-1', 'user-1').subscribe((result) => {
      awarded = result;
    });
    expect(http.post).toHaveBeenCalledWith(expect.stringContaining('/admin/badges/badge-1/award'), {
      userId: 'user-1',
    });
    expect(awarded?.unlockedAt).toBe('2026-12-05T00:00:00.000Z');
  });
});
