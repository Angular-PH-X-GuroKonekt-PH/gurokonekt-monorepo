import { Component, NO_ERRORS_SCHEMA, inject } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { Page } from '@nativescript/core';
import { ScreenService } from '../../core/layout/screen.service';
import { AchievementsComponent } from '../achievements/achievements.component';
import { SettingsTopBarComponent } from './settings-top-bar.component';

/** Web achievements-section page: the achievements section in embedded mode. */
@Component({
  selector: 'gk-settings-achievements',
  imports: [NativeScriptCommonModule, AchievementsComponent, SettingsTopBarComponent],
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    <GridLayout rows="auto, *" class="bg-white">
      <gk-settings-top-bar row="0" title="Achievements"></gk-settings-top-bar>
      <ScrollView row="1">
        <StackLayout [width]="screen.contentWidth()" horizontalAlignment="center" class="px-4 py-5">
          <gk-achievements [embedded]="true"></gk-achievements>
        </StackLayout>
      </ScrollView>
    </GridLayout>
  `,
})
export class SettingsAchievementsComponent {
  protected readonly screen = inject(ScreenService);

  constructor() {
    inject(Page).actionBarHidden = true;
  }
}
