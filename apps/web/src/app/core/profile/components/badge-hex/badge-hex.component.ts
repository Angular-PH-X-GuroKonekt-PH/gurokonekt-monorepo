import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { badgeArtFor } from '../../badge-art';

let nextGradientId = 0;

@Component({
  selector: 'app-badge-hex',
  templateUrl: './badge-hex.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0' },
})
export class BadgeHexComponent {
  readonly code = input.required<string>();

  protected readonly gradientId = `badge-hex-${++nextGradientId}`;
  protected readonly art = computed(() => badgeArtFor(this.code()));
}
