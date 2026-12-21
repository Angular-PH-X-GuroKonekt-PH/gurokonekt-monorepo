import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BadgeHex } from '@gurokonekt/ui';
import { Subject, catchError, concat, debounceTime, map, merge, of, switchMap } from 'rxjs';
import { AwardableUser } from '../../../interfaces/awardable-user.interface';
import { SpecialBadge } from '../../../interfaces/special-badge.interface';
import { SpecialBadgesService } from '../../../services/special-badges.service';

interface UserSearchState {
  searching: boolean;
  users: AwardableUser[];
  error: string | null;
}

const IDLE_SEARCH: UserSearchState = { searching: false, users: [], error: null };

@Component({
  selector: 'app-award-badge-modal',
  imports: [FormsModule, BadgeHex],
  templateUrl: './award-badge-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AwardBadgeModal {
  private readonly badgesService = inject(SpecialBadgesService);
  private readonly submitTerm = new Subject<string>();

  readonly badge = input.required<SpecialBadge>();
  readonly awarding = input(false);
  readonly awardError = input<string | null>(null);

  readonly closed = output<void>();
  readonly confirmed = output<AwardableUser>();
  readonly draftChanged = output<void>();

  protected readonly query = signal('');
  protected readonly selectedUser = signal<AwardableUser | null>(null);

  private readonly searchState = toSignal(
    merge(toObservable(this.query).pipe(debounceTime(300)), this.submitTerm).pipe(
      switchMap((raw) => this.fetchUsers(raw)),
    ),
    { initialValue: IDLE_SEARCH },
  );

  protected readonly searching = computed(() => this.searchState().searching);
  protected readonly users = computed(() => this.searchState().users);
  protected readonly searchError = computed(() => this.searchState().error);

  protected onQueryInput(value: string): void {
    this.query.set(value);
    this.selectedUser.set(null);
    this.draftChanged.emit();
  }

  protected searchNow(): void {
    this.submitTerm.next(this.query());
  }

  protected selectUser(user: AwardableUser): void {
    this.selectedUser.set(user);
    this.draftChanged.emit();
  }

  protected confirm(): void {
    const user = this.selectedUser();
    if (!user || this.awarding()) return;
    this.confirmed.emit(user);
  }

  protected close(): void {
    if (this.awarding()) return;
    this.closed.emit();
  }

  private fetchUsers(raw: string) {
    const term = raw.trim();
    if (term.length < 2) {
      return of(IDLE_SEARCH);
    }

    return concat(
      of<UserSearchState>({ searching: true, users: [], error: null }),
      this.badgesService.searchUsers(term).pipe(
        map((users): UserSearchState => ({ searching: false, users, error: null })),
        catchError(() => of<UserSearchState>({ searching: false, users: [], error: 'User search failed. Try again.' })),
      ),
    );
  }
}
