import { Injectable, NgZone, computed, inject, signal } from '@angular/core';
import { Application, Device, Screen } from '@nativescript/core';

/** Window width (DIPs) below which even a tablet uses the phone layout (e.g. narrow iPad split view). */
const TABLET_MIN_WIDTH = 600;
/** Max content width on tablets, like the web's centred form card. */
const TABLET_MAX_CONTENT_WIDTH = 640;

/**
 * Screen size signals for responsive layouts. NativeScript doesn't apply
 * Tailwind's sm:/md: breakpoints, so templates bind to these instead.
 */
@Injectable({ providedIn: 'root' })
export class ScreenService {
  private readonly zone = inject(NgZone);

  /** Current width of the app window in DIPs (updates on rotation / resize). */
  readonly width = signal(Screen.mainScreen.widthDIPs);
  readonly height = signal(Screen.mainScreen.heightDIPs);

  private readonly isTabletDevice = Device.deviceType === 'Tablet';

  /**
   * Tablet layout on iPad / Android tablets in either orientation. Based on the
   * device type plus window width, not height: Android shrinks the window when
   * the keyboard opens, which must not flip the layout mid-typing.
   */
  readonly isTablet = computed(() => this.isTabletDevice && this.width() >= TABLET_MIN_WIDTH);
  readonly isLandscape = computed(() => this.width() > this.height());

  /** Width of the main content column: full width on phones, centred column on tablets. */
  readonly contentWidth = computed<number | '100%'>(() =>
    this.isTablet() ? Math.min(this.width() - 64, TABLET_MAX_CONTENT_WIDTH) : '100%',
  );

  /** Wider column for the role cards on tablets (two cards side by side). */
  readonly wideContentWidth = computed<number | '100%'>(() =>
    this.isTablet() ? Math.min(this.width() - 64, 960) : '100%',
  );

  constructor() {
    Application.on(Application.orientationChangedEvent, () => {
      // Dimensions settle after the rotation event; read them on the next tick.
      setTimeout(() => this.zone.run(() => this.refreshFromScreen()), 0);
    });
  }

  /** Call from a root view's layoutChanged to track the real window size (e.g. iPad split view). */
  updateFromSize(width: number, height: number): void {
    if (width > 0 && height > 0 && (width !== this.width() || height !== this.height())) {
      this.zone.run(() => {
        this.width.set(width);
        this.height.set(height);
      });
    }
  }

  private refreshFromScreen(): void {
    this.width.set(Screen.mainScreen.widthDIPs);
    this.height.set(Screen.mainScreen.heightDIPs);
  }
}
