import { Component, NO_ERRORS_SCHEMA, OnInit, ViewContainerRef, computed, inject, signal } from '@angular/core';
import { ModalDialogService, NativeScriptCommonModule, RouterExtensions } from '@nativescript/angular';
import { ScrollEventData, ScrollView } from '@nativescript/core';
import type { MentorSearchItemInterface } from '@gurokonekt/models/interfaces/search/search.model';
import { ScreenService } from '../../core/layout/screen.service';
import { EMPTY_FILTERS, MentorSearchFilters, MentorSearchService } from '../../core/mentor/mentor-search.service';
import { ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { MentorRecommendedCardComponent } from '../dashboard/dashboard-parts.component';
import { EXPERIENCE_OPTIONS, MentorFiltersModalComponent } from './mentor-filters-modal.component';
import { languageLabel } from './mentor-display';
import { MentorInfoCardComponent } from './mentor-info-card.component';

const PAGE_SIZE = 10;

interface ActiveChip {
  key: string;
  label: string;
  remove: (filters: MentorSearchFilters) => MentorSearchFilters;
}

/** Mirrors apps/web/src/app/features/mentee/pages/mentee-find-mentors-page (infinite scroll instead of the pager). */
@Component({
  selector: 'gk-find-mentors',
  imports: [NativeScriptCommonModule, IconComponent, MentorInfoCardComponent, MentorRecommendedCardComponent],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './find-mentors.component.html',
  styleUrls: ['./find-mentors.component.css'],
})
export class FindMentorsComponent implements OnInit {
  private readonly search = inject(MentorSearchService);
  private readonly modal = inject(ModalDialogService);
  private readonly vcr = inject(ViewContainerRef);
  private readonly router = inject(RouterExtensions);
  protected readonly profile = inject(ProfileService);
  protected readonly screen = inject(ScreenService);

  protected readonly nameDraft = signal('');
  protected readonly filters = signal<MentorSearchFilters>({ ...EMPTY_FILTERS });

  protected readonly mentors = signal<MentorSearchItemInterface[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly error = signal<string | null>(null);
  private page = 1;
  private requestId = 0;

  protected readonly recommended = signal<MentorSearchItemInterface[] | null>(null);
  protected readonly recommendedPersonalized = signal(false);
  protected readonly recommendedError = signal<string | null>(null);
  protected readonly skeletons = [1, 2, 3, 4, 5, 6];

  /** Web hasActiveFilters (rating excluded). */
  protected readonly hasActiveFilters = computed(() => {
    const f = this.filters();
    return (
      !!f.name?.trim() ||
      f.skills.length > 0 ||
      f.expertise.length > 0 ||
      f.availabilityDay.length > 0 ||
      !!f.language ||
      f.minYearsExperience != null ||
      f.maxYearsExperience != null
    );
  });

  protected readonly filterCount = computed(() => this.chips().length);

  protected readonly chips = computed<ActiveChip[]>(() => {
    const f = this.filters();
    const chips: ActiveChip[] = [];
    for (const v of f.expertise) chips.push({ key: 'e' + v, label: v, remove: (x) => ({ ...x, expertise: x.expertise.filter((e) => e !== v) }) });
    for (const v of f.skills) chips.push({ key: 's' + v, label: v, remove: (x) => ({ ...x, skills: x.skills.filter((e) => e !== v) }) });
    for (const v of f.availabilityDay) {
      chips.push({
        key: 'd' + v,
        label: v.charAt(0).toUpperCase() + v.slice(1),
        remove: (x) => ({ ...x, availabilityDay: x.availabilityDay.filter((e) => e !== v) }),
      });
    }
    const experience = EXPERIENCE_OPTIONS.find(
      (o) => o.label !== 'All' && o.min === (f.minYearsExperience ?? null) && o.max === (f.maxYearsExperience ?? null),
    );
    if (experience) {
      chips.push({ key: 'x', label: experience.label, remove: (x) => ({ ...x, minYearsExperience: null, maxYearsExperience: null }) });
    }
    if (f.language) chips.push({ key: 'l', label: languageLabel(f.language), remove: (x) => ({ ...x, language: null }) });
    return chips;
  });

  ngOnInit(): void {
    void this.profile.ensureLoaded();
    void this.loadRecommended();
    void this.reload();
  }

  protected submitSearch(): void {
    this.filters.set({ ...this.filters(), name: this.nameDraft().trim() || null });
    void this.reload();
  }

  protected clearName(): void {
    this.nameDraft.set('');
    if (this.filters().name) {
      this.filters.set({ ...this.filters(), name: null });
      void this.reload();
    }
  }

  protected async openFilters(): Promise<void> {
    const result = (await this.modal.showModal(MentorFiltersModalComponent, {
      viewContainerRef: this.vcr,
      context: { ...this.filters(), name: this.nameDraft().trim() || null },
      fullscreen: __ANDROID__,
      animated: true,
      ios: { presentationStyle: UIModalPresentationStyle.FormSheet },
    })) as MentorSearchFilters | null | undefined;
    if (!result) return;
    if (!result.name) this.nameDraft.set('');
    this.filters.set(result);
    void this.reload();
  }

  protected removeChip(chip: ActiveChip): void {
    this.filters.set(chip.remove(this.filters()));
    void this.reload();
  }

  protected countLabel(): string {
    const total = this.total();
    return `Showing ${this.mentors().length} of ${total} mentor${total === 1 ? '' : 's'} found`;
  }

  protected async onRefresh(args: { object: { refreshing: boolean } }): Promise<void> {
    try {
      await Promise.all([this.reload(), this.hasActiveFilters() ? Promise.resolve() : this.loadRecommended()]);
    } finally {
      args.object.refreshing = false;
    }
  }

  protected onScroll(args: ScrollEventData): void {
    const view = args.object as ScrollView;
    if (view.scrollableHeight - args.scrollY < 400) void this.loadMore();
  }

  protected openProfile(mentor: MentorSearchItemInterface): void {
    this.router.navigate(['/mentor', mentor.id]);
  }

  private async reload(): Promise<void> {
    const id = ++this.requestId;
    this.page = 1;
    this.loading.set(true);
    this.error.set(null);
    try {
      const result = await this.search.search(this.filters(), 1, PAGE_SIZE);
      if (id !== this.requestId) return;
      this.mentors.set(result.results);
      this.total.set(result.total);
    } catch (error) {
      if (id !== this.requestId) return;
      this.mentors.set([]);
      this.total.set(0);
      this.error.set((error as Error)?.message || 'Unable to load mentors. Please try again.');
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  private async loadMore(): Promise<void> {
    if (this.loading() || this.loadingMore() || this.mentors().length >= this.total()) return;
    const id = this.requestId;
    this.loadingMore.set(true);
    try {
      const result = await this.search.search(this.filters(), this.page + 1, PAGE_SIZE);
      if (id !== this.requestId) return;
      this.page += 1;
      const seen = new Set(this.mentors().map((m) => m.id));
      this.mentors.set([...this.mentors(), ...result.results.filter((m) => !seen.has(m.id))]);
      this.total.set(result.total);
    } catch {
      // Keep what's shown; scrolling again retries.
    } finally {
      if (id === this.requestId) this.loadingMore.set(false);
    }
  }

  private async loadRecommended(): Promise<void> {
    this.recommendedError.set(null);
    try {
      const result = await this.search.recommended(6);
      this.recommended.set(result.results);
      this.recommendedPersonalized.set(result.isPersonalized);
    } catch (error) {
      this.recommended.set([]);
      this.recommendedError.set((error as Error)?.message || 'Unable to load recommendations. Please try again.');
    }
  }
}
