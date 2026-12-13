import { Component, computed, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import {
  MentorManagementService,
  MentorListItem,
  MentorDetail,
  MentorsQueryParams,
} from '../../services/mentor-management.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { ViewMentorProfileModalComponent } from '../modals/view-mentor-profile-modal/view-mentor-profile-modal';
import { RejectMentorModalComponent } from '../modals/reject-mentor-modal/reject-mentor-modal';
import { SortableHeaderComponent } from '../../../../shared/components/sortable-header/sortable-header.component';

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected' | 'inactive';
type FeaturedFilter = 'all' | 'featured' | 'not-featured';
type SortField = NonNullable<MentorsQueryParams['sortBy']>;

const DEFAULT_SORT_FIELD: SortField = 'createdAt';
const DEFAULT_SORT_ORDER = 'desc' as const;
const MENTOR_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Component({
  selector: 'app-mentor-table',
  imports: [
    DatePipe,
    ViewMentorProfileModalComponent,
    RejectMentorModalComponent,
    SortableHeaderComponent,
  ],
  templateUrl: './mentor-table.html',
})
export class MentorTableComponent implements OnInit, OnDestroy {
  private readonly mentorService = inject(MentorManagementService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly searchSubject = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  // Data
  protected mentors = signal<MentorListItem[]>([]);
  protected isLoading = signal(false);
  protected total = signal(0);
  protected totalPages = signal(0);
  protected page = signal(1);
  protected readonly limit = 20;

  // Filters
  protected statusFilter = signal<StatusFilter>('all');
  protected featuredFilter = signal<FeaturedFilter>('all');
  protected search = signal('');
  protected dateFrom = signal('');
  protected dateTo = signal('');

  /** Id of the mentor whose featured toggle is currently in flight, if any. */
  protected featuringId = signal<string | null>(null);

  // Sorting — null field means no explicit sort, so the default is used
  protected sortBy = signal<SortField | null>(null);
  protected sortOrder = signal<'asc' | 'desc'>(DEFAULT_SORT_ORDER);

  // Dropdown
  protected openDropdownId = signal<string | null>(null);
  protected submitting = signal(false);

  // Inline confirm
  protected confirmAction = signal<{ mentorId: string; type: 'approve' | 'deactivate' } | null>(null);

  // Modal state
  protected selectedMentor = signal<MentorListItem | null>(null);
  protected showViewModal = signal(false);
  protected showRejectModal = signal(false);

  /**
   * The live row for the mentor being viewed, resolved out of `mentors()` so an
   * optimistic featured patch is reflected in the open modal. Falls back to the
   * captured selection if the row has left the current page.
   */
  protected viewingMentor = computed<MentorListItem | null>(() => {
    const selected = this.selectedMentor();
    if (!selected) return null;
    return this.mentors().find((m) => m.id === selected.id) ?? selected;
  });

  constructor() {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe((value) => {
      this.search.set(value);
      this.page.set(1);
      this.loadMentors();
    });
  }

  ngOnInit(): void {
    this.loadMentors();
    this.openLinkedMentor();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadMentors(): void {
    this.isLoading.set(true);
    const params: MentorsQueryParams = {
      status: this.statusFilter(),
      sortBy: this.sortBy() ?? DEFAULT_SORT_FIELD,
      sortOrder: this.sortBy() ? this.sortOrder() : DEFAULT_SORT_ORDER,
      page: this.page(),
      limit: this.limit,
      ...(this.search() && { search: this.search() }),
      ...(this.dateFrom() && { dateFrom: this.dateFrom() }),
      ...(this.dateTo() && { dateTo: this.dateTo() }),
      ...(this.featuredFilter() !== 'all' && {
        isFeatured: this.featuredFilter() === 'featured',
      }),
    };

    this.mentorService.getMentors(params).subscribe({
      next: (res) => {
        if (res.data) {
          this.mentors.set(res.data.data);
          this.total.set(res.data.total);
          this.totalPages.set(res.data.totalPages);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  protected onStatusFilterChange(status: StatusFilter): void {
    this.statusFilter.set(status);
    this.page.set(1);
    this.loadMentors();
  }

  protected onFeaturedFilterChange(featured: FeaturedFilter): void {
    this.featuredFilter.set(featured);
    this.page.set(1);
    this.loadMentors();
  }

  protected onSearchInput(value: string): void {
    this.searchSubject.next(value);
  }

  protected onDateFromChange(value: string): void {
    this.dateFrom.set(value);
    this.page.set(1);
    this.loadMentors();
  }

  protected onDateToChange(value: string): void {
    this.dateTo.set(value);
    this.page.set(1);
    this.loadMentors();
  }

  /** Cycles the clicked column: ascending -> descending -> cleared. */
  protected onSort(field: string): void {
    const next = field as SortField;
    if (this.sortBy() !== next) {
      this.sortBy.set(next);
      this.sortOrder.set('asc');
    } else if (this.sortOrder() === 'asc') {
      this.sortOrder.set('desc');
    } else {
      this.sortBy.set(null);
      this.sortOrder.set(DEFAULT_SORT_ORDER);
    }
    this.page.set(1);
    this.loadMentors();
  }

  protected onPageChange(newPage: number): void {
    this.page.set(newPage);
    this.loadMentors();
  }

  // Dropdown
  protected toggleDropdown(id: string, event: Event): void {
    event.stopPropagation();
    this.openDropdownId.set(this.openDropdownId() === id ? null : id);
  }

  protected closeDropdown(): void {
    this.openDropdownId.set(null);
  }

  // Status display helpers
  protected getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      pending_approval: 'Pending',
      pending_review: 'Pending',
      approved: 'Approved',
      rejected: 'Rejected',
      inactive: 'Inactive',
    };
    return labels[status] ?? status;
  }

  protected getStatusClass(status: string): string {
    const classes: Record<string, string> = {
      pending_approval: 'bg-yellow-50 text-yellow-700',
      pending_review: 'bg-yellow-50 text-yellow-700',
      approved: 'bg-green-50 text-green-700',
      rejected: 'bg-red-50 text-red-700',
      inactive: 'bg-gray-100 text-gray-600',
    };
    return classes[status] ?? 'bg-gray-100 text-gray-500';
  }

  protected isPending(status: string): boolean {
    return status === 'pending_approval' || status === 'pending_review';
  }

  // Featured
  /**
   * Mirrors the backend's `MentorAccess.isApprovedMentor` rule so the switch is
   * disabled for exactly the mentors the API would reject with a 409.
   */
  protected canBeFeatured(mentor: MentorListItem): boolean {
    return (
      mentor.status === 'approved' &&
      mentor.isMentorApproved &&
      mentor.isMentorProfileComplete
    );
  }

  /**
   * Toggles a mentor's featured status optimistically.
   *
   * The list is deliberately NOT reloaded on success — the local patch is
   * already correct, and a reload would throw away the admin's page and scroll
   * position. On failure the row is restored to its previous value.
   */
  protected onToggleFeatured(mentor: MentorListItem): void {
    if (this.featuringId()) return;

    const next = !mentor.isFeatured;
    // Un-featuring is always allowed, so a mentor who has since lost
    // eligibility can still be retracted.
    if (next && !this.canBeFeatured(mentor)) return;

    const previous = mentor.isFeatured;
    const previousFeaturedAt = mentor.featuredAt;

    this.patchFeatured(mentor.id, next, next ? new Date().toISOString() : null);
    this.featuringId.set(mentor.id);

    this.mentorService.setFeatured(mentor.id, next).subscribe({
      next: () => {
        this.featuringId.set(null);
        this.toast.success(
          next
            ? 'Mentor added to the Featured Mentors section.'
            : 'Mentor removed from the Featured Mentors section.',
        );
      },
      error: () => {
        this.patchFeatured(mentor.id, previous, previousFeaturedAt);
        this.featuringId.set(null);
        this.toast.error(
          next
            ? 'Could not feature this mentor. Please try again.'
            : 'Could not remove this mentor from featured. Please try again.',
        );
      },
    });
  }

  /** Called by the profile modal, which only knows the mentor id. */
  protected onToggleFeaturedById(mentorId: string): void {
    const mentor = this.mentors().find((m) => m.id === mentorId);
    if (mentor) this.onToggleFeatured(mentor);
  }

  private patchFeatured(
    mentorId: string,
    isFeatured: boolean,
    featuredAt: string | null,
  ): void {
    this.mentors.update((mentors) =>
      mentors.map((m) =>
        m.id === mentorId ? { ...m, isFeatured, featuredAt } : m,
      ),
    );
  }

  // Action openers
  protected openViewProfile(mentor: MentorListItem): void {
    this.selectedMentor.set(mentor);
    this.showViewModal.set(true);
    this.closeDropdown();
  }

  /**
   * Email links land on /mentor-management?mentorId=... Open that profile and
   * narrow the table to their email so Approve and Reject are on the same page.
   */
  protected openLinkedMentor(): void {
    const mentorId = this.route.snapshot.queryParamMap.get('mentorId')?.trim() ?? '';
    if (!MENTOR_ID_PATTERN.test(mentorId)) return;

    this.mentorService.getMentor(mentorId).subscribe({
      next: (res) => {
        const detail = res.status === 'success' ? res.data : null;
        if (!detail) {
          this.toast.error('That mentor could not be found.');
          return;
        }
        this.search.set(detail.email);
        this.page.set(1);
        this.loadMentors();
        this.openViewProfile(this.toListItem(detail));
      },
      error: () => this.toast.error('That mentor could not be found.'),
    });
  }

  protected toListItem(detail: MentorDetail): MentorListItem {
    return {
      id: detail.id,
      firstName: detail.firstName,
      middleName: detail.middleName,
      lastName: detail.lastName,
      email: detail.email,
      status: detail.status,
      isMentorApproved: detail.isMentorApproved,
      isMentorProfileComplete: detail.isMentorProfileComplete,
      isProfileComplete: detail.isProfileComplete,
      createdAt: detail.createdAt,
      avatarUrl: detail.avatarUrl,
      isFeatured: detail.mentorProfile?.isFeatured ?? false,
      featuredAt: detail.mentorProfile?.featuredAt ?? null,
    };
  }

  protected openReject(mentor: MentorListItem): void {
    this.selectedMentor.set(mentor);
    this.showRejectModal.set(true);
    this.closeDropdown();
  }

  protected openConfirm(mentor: MentorListItem, type: 'approve' | 'deactivate'): void {
    this.selectedMentor.set(mentor);
    this.confirmAction.set({ mentorId: mentor.id, type });
    this.closeDropdown();
  }

  // Modal close handlers
  protected closeViewModal(): void {
    this.showViewModal.set(false);
    this.selectedMentor.set(null);
  }

  protected closeRejectModal(): void {
    this.showRejectModal.set(false);
    this.selectedMentor.set(null);
  }

  protected cancelConfirm(): void {
    this.confirmAction.set(null);
    this.selectedMentor.set(null);
  }

  // Action executors
  protected executeConfirm(): void {
    const action = this.confirmAction();
    if (!action) return;
    this.submitting.set(true);
    const call = action.type === 'approve'
      ? this.mentorService.approveMentor(action.mentorId)
      : this.mentorService.deactivateMentor(action.mentorId);

    call.subscribe({
      next: () => { this.submitting.set(false); this.cancelConfirm(); this.loadMentors(); },
      error: () => this.submitting.set(false),
    });
  }

  protected onRejectConfirmed(reason: string): void {
    const mentor = this.selectedMentor();
    if (!mentor) return;
    this.submitting.set(true);
    this.mentorService.rejectMentor(mentor.id, reason).subscribe({
      next: () => { this.submitting.set(false); this.closeRejectModal(); this.loadMentors(); },
      error: () => this.submitting.set(false),
    });
  }

  protected getConfirmMessage(type: 'approve' | 'deactivate'): string {
    return type === 'approve'
      ? 'Approve this mentor application?'
      : 'Deactivate this mentor account?';
  }
}
