import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from '../../../../shared/services/toast.service';
import { AwardBadgeModal } from '../../components/modals/award-badge-modal/award-badge-modal';
import { SpecialBadge } from '../../interfaces/special-badge.interface';
import { SpecialBadgesService } from '../../services/special-badges.service';
import { SpecialBadgesPage } from './special-badges.page';

const foundingMentor: SpecialBadge = {
  id: 'badge-1',
  code: 'SPECIAL_FOUNDING_MENTOR',
  name: 'Founding Mentor',
  description: 'One of the original mentors of GuroKonekt',
  category: 'SPECIAL' as SpecialBadge['category'],
  rarity: 'LEGENDARY' as SpecialBadge['rarity'],
  requirementType: 'manual',
  requirementValue: 1,
  active: true,
  unlockedCount: 2,
};

describe('SpecialBadgesPage', () => {
  let fixture: ComponentFixture<SpecialBadgesPage>;
  let component: SpecialBadgesPage;
  let toast: { success: ReturnType<typeof vi.fn> };
  let badgesService: {
    listSpecial: ReturnType<typeof vi.fn>;
    searchUsers: ReturnType<typeof vi.fn>;
    award: ReturnType<typeof vi.fn>;
  };

  function awardModal(): AwardBadgeModal {
    return fixture.debugElement.query(By.directive(AwardBadgeModal)).componentInstance;
  }

  beforeEach(async () => {
    badgesService = {
      listSpecial: vi.fn().mockReturnValue(of([foundingMentor])),
      searchUsers: vi.fn().mockReturnValue(
        of([
          { id: 'user-1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', role: 'mentor' },
        ]),
      ),
      award: vi.fn(),
    };
    toast = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [SpecialBadgesPage],
      providers: [
        { provide: SpecialBadgesService, useValue: badgesService },
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpecialBadgesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('shows the special badges an admin can award', () => {
    expect(badgesService.listSpecial).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Founding Mentor');
    expect(fixture.nativeElement.textContent).toContain('Awarded to 2 users');
    expect(fixture.nativeElement.textContent).toContain('Legendary');
    expect(fixture.nativeElement.querySelector('svg')).toBeTruthy();
  });

  it('searches for a user and records the award date', async () => {
    badgesService.award.mockReturnValue(
      of({
        id: 'ub-1',
        userId: 'user-1',
        badgeId: 'badge-1',
        unlocked: true,
        unlockedAt: '2026-12-05T09:00:00.000Z',
        awardedById: 'admin-1',
      }),
    );

    component['openAward'](foundingMentor);
    fixture.detectChanges();
    const modal = awardModal();
    modal['onQueryInput']('ada');
    modal['searchNow']();
    fixture.detectChanges();

    expect(badgesService.searchUsers).toHaveBeenCalledWith('ada');
    expect(fixture.nativeElement.textContent).toContain('Ada Lovelace');

    modal['selectUser'](modal['users']()[0]);
    modal['confirm']();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(badgesService.award).toHaveBeenCalledWith('badge-1', 'user-1');
    expect(toast.success).toHaveBeenCalledWith(
      'Founding Mentor was awarded to Ada Lovelace on Dec 5, 2026.',
      'Badge awarded',
    );
    expect(fixture.nativeElement.textContent).toContain('Awarded to 3 users');
  });

  it('keeps the badge unawarded when the user already has it', async () => {
    badgesService.award.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { message: 'This user already has this badge' },
          }),
      ),
    );

    component['openAward'](foundingMentor);
    fixture.detectChanges();
    const modal = awardModal();
    modal['selectUser']({
      id: 'user-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      role: 'mentor',
    });
    modal['confirm']();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('This user already has this badge');
    expect(fixture.nativeElement.textContent).toContain('Awarded to 2 users');
  });
});
