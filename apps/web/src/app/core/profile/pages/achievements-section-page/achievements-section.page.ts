import { ChangeDetectionStrategy, Component } from '@angular/core';

import { AchievementsSectionComponent } from '../../components/achievements-section/achievements-section.component';

@Component({
  selector: 'app-achievements-section-page',
  imports: [AchievementsSectionComponent],
  templateUrl: './achievements-section.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AchievementsSectionPage {}
