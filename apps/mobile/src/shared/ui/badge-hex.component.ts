import { Component, NO_ERRORS_SCHEMA, computed, input } from '@angular/core';
import { NativeScriptCommonModule } from '@nativescript/angular';
import { badgeArtFor } from '@gurokonekt/ui/badge/badge-art';

/**
 * Same artwork as the web's gk-badge-hex (lib/ui/src/lib/badge/badge-hex.html),
 * built as an SVG string for SVGView.
 */
export function badgeHexSvg(code: string): string {
  const art = badgeArtFor(code);
  const marks = art.marks
    .map((mark) => {
      const attrs = [`d="${mark.d}"`];
      if (mark.stroke) {
        attrs.push(
          'fill="none"',
          `stroke="${mark.stroke}"`,
          `stroke-width="${mark.width || 2}"`,
          'stroke-linecap="round"',
          'stroke-linejoin="round"',
        );
      } else {
        attrs.push(`fill="${mark.fill || '#fff'}"`);
      }
      if (mark.rule) attrs.push(`fill-rule="${mark.rule}"`);
      return `<path ${attrs.join(' ')}/>`;
    })
    .join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 88">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="${art.from}"/><stop offset="100%" stop-color="${art.to}"/>` +
    `</linearGradient></defs>` +
    `<polygon points="40,2 76,22 76,66 40,86 4,66 4,22" fill="url(#g)"/>` +
    `<polygon points="40,2 76,22 40,30 4,22" fill="#fff" fill-opacity="0.22"/>` +
    `<g transform="translate(24,28)">${marks}</g>` +
    `</svg>`
  );
}

/** Web: h-16 w-[3.65rem] (64 × 58). */
@Component({
  selector: 'gk-badge-hex',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA],
  template: `<SVGView [src]="svg()" [width]="width()" [height]="height()" stretch="aspectFit"></SVGView>`,
})
export class BadgeHexComponent {
  readonly code = input.required<string>();
  readonly height = input(64);

  protected readonly width = computed(() => Math.round((this.height() * 80) / 88));
  protected readonly svg = computed(() => badgeHexSvg(this.code()));
}
