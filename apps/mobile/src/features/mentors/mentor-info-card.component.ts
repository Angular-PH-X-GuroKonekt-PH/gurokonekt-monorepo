import { Component, NO_ERRORS_SCHEMA, computed, inject, input, output } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import type { MentorSearchItemInterface } from '@gurokonekt/models/interfaces/search/search.model';
import { FALLBACK_AVATAR, ProfileService } from '../../core/profile/profile.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { availabilityLabels, languageLabel } from './mentor-display';

/** Web features/mentee/components/mentor-info-card. */
@Component({
  selector: 'gk-mentor-info-card',
  imports: [NativeScriptCommonModule, IconComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <StackLayout class="card bg-white">
      <GridLayout columns="auto, *" rows="auto">
        <Image col="0" [src]="avatar()" width="64" height="64" class="avatar" stretch="aspectFill"></Image>
        <StackLayout col="1" class="ml-4" verticalAlignment="center">
          <Label [text]="name()" class="text-base font-bold text-blue-950"></Label>
          <Label [text]="profile()?.title || 'Mentor'" class="mt-1 text-sm font-medium text-slate-600"></Label>
          @if (profile()?.areasOfExpertise?.length) {
            <Label [text]="profile()!.areasOfExpertise.join(', ')" class="mt-1 text-xs text-slate-400" textWrap="true" maxLines="2"></Label>
          }
        </StackLayout>
      </GridLayout>

      <FlexboxLayout flexWrap="wrap" class="mt-4">
        @for (skill of skills(); track skill) {
          <Label [text]="skill.toUpperCase()" class="chip"></Label>
        }
        @if (extraSkills() > 0) {
          <Label [text]="'+' + extraSkills() + ' more'" class="chip chip-more"></Label>
        }
        @if (!skills().length) {
          <Label text="No skills listed" class="chip chip-empty"></Label>
        }
      </FlexboxLayout>

      <GridLayout columns="*, 10, *" rows="auto" class="mt-3">
        <StackLayout col="0" class="fact">
          <GridLayout columns="auto, *" rows="auto">
            <gk-icon col="0" name="academic-cap" color="#F97316" [size]="14"></gk-icon>
            <Label col="1" text="Experience" class="fact-label ml-1" verticalAlignment="center"></Label>
          </GridLayout>
          <Label [text]="experience()" class="fact-value"></Label>
        </StackLayout>
        <StackLayout col="2" class="fact">
          <GridLayout columns="auto, *" rows="auto">
            <gk-icon col="0" name="chat-bubble-left-right" color="#F97316" [size]="14"></gk-icon>
            <Label col="1" text="Languages" class="fact-label ml-1" verticalAlignment="center"></Label>
          </GridLayout>
          <Label [text]="language()" class="fact-value"></Label>
        </StackLayout>
      </GridLayout>

      <StackLayout class="mt-3">
        <Label text="Availability" class="fact-label"></Label>
        <GridLayout columns="*, auto" rows="auto" class="mt-1">
          <Label col="0" [text]="availability()[0] || 'No schedule yet'" class="text-xs font-semibold text-emerald-700" textWrap="true"></Label>
          @if (availability().length > 1) {
            <Label col="1" [text]="'+' + (availability().length - 1) + ' more'" class="more-pill ml-2" verticalAlignment="center"></Label>
          }
        </GridLayout>
      </StackLayout>

      <Button text="View Profile" class="view-button mt-4" (tap)="viewProfile.emit(mentor())"></Button>
    </StackLayout>
  `,
  styles: [
    `
      .card {
        border-radius: 24;
        border-width: 1;
        border-color: #e2e8f0;
        padding: 18;
        margin-bottom: 14;
        box-shadow: 0 10 28 rgba(15, 23, 42, 0.05);
      }
      .avatar {
        border-radius: 16;
        border-width: 1;
        border-color: #e2e8f0;
      }
      .chip {
        border-radius: 999;
        background-color: #eff6ff;
        color: #1e3a8a;
        font-size: 11;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        padding: 4 10;
        margin: 0 6 6 0;
      }
      .chip-more {
        background-color: #f1f5f9;
        color: #475569;
      }
      .chip-empty {
        background-color: #f8fafc;
        color: #64748b;
      }
      .fact {
        border-radius: 12;
        background-color: #f8fafc;
        padding: 10;
      }
      .fact-label {
        font-size: 10;
        font-family: 'Inter-Bold', 'Inter';
        font-weight: 700;
        color: #94a3b8;
        letter-spacing: 0.06;
      }
      .fact-value {
        margin-top: 4;
        font-size: 13;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
        color: #172554;
      }
      .more-pill {
        border-radius: 999;
        background-color: #ecfdf5;
        color: #047857;
        font-size: 11;
        padding: 2 8;
      }
      .view-button {
        border-radius: 12;
        min-height: 44;
        background-color: #f97316;
        color: #ffffff;
        font-size: 14;
        font-family: 'Inter-SemiBold', 'Inter';
        font-weight: 600;
      }
    `,
  ],
})
export class MentorInfoCardComponent {
  private readonly viewerProfile = inject(ProfileService);

  readonly mentor = input.required<MentorSearchItemInterface>();
  readonly viewProfile = output<MentorSearchItemInterface>();

  protected readonly profile = computed(() => this.mentor().mentorProfiles?.[0] ?? null);
  protected readonly avatar = computed(() => this.mentor().avatarAttachments?.[0]?.publicUrl || FALLBACK_AVATAR);
  protected readonly name = computed(() => {
    const m = this.mentor();
    return [m.firstName, m.lastName, m.suffix].filter(Boolean).join(' ');
  });
  protected readonly skills = computed(() => (this.profile()?.skills ?? []).slice(0, 5));
  protected readonly extraSkills = computed(() => Math.max(0, (this.profile()?.skills?.length ?? 0) - 5));
  protected readonly experience = computed(() => {
    const years = this.profile()?.yearsOfExperience;
    return years ? `${years}+ Years` : 'Not listed';
  });
  protected readonly language = computed(() => languageLabel(this.mentor().language));
  protected readonly availability = computed(() =>
    availabilityLabels(
      this.profile()?.availability,
      this.profile()?.availabilityTimezone || this.mentor().timezone || 'UTC',
      this.viewerProfile.displayTimezone(),
    ),
  );
}
