import { Component, ElementRef, NO_ERRORS_SCHEMA, ViewChild, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { CoreTypes, View } from '@nativescript/core';
import { filter, firstValueFrom, take } from 'rxjs';

/** Never hold the app behind the splash longer than this, even if the first navigation stalls. */
const MAX_WAIT_MS = 6000;
const MIN_PULSES = 2;

/**
 * Animated continuation of the native launch screen: same gradient and logo at the same size and
 * position, so the handoff is seamless. The logo pulses while the entry guard restores the session,
 * then zooms in and fades out to reveal the first page. Placed once, above the router outlet.
 */
@Component({
  selector: 'gk-launch-splash',
  schemas: [NO_ERRORS_SCHEMA],
  template: `
    @if (visible()) {
      <GridLayout #overlay class="launch-splash" iosOverflowSafeArea="true">
        <Image
          #logo
          src="~/assets/logos/logo-white-no-bg.png"
          width="120"
          height="120"
          stretch="aspectFit"
          horizontalAlignment="center"
          verticalAlignment="center"
          (loaded)="play()"
        ></Image>
      </GridLayout>
    }
  `,
  styles: [
    `
      /* Same as the launch screen and the Find Mentor hero */
      .launch-splash {
        background: linear-gradient(to bottom right, #020617, #172554, #312e81);
      }
    `,
  ],
})
export class LaunchSplashComponent {
  private readonly router = inject(Router);
  protected readonly visible = signal(true);

  @ViewChild('overlay') private overlay?: ElementRef<View>;
  @ViewChild('logo') private logo?: ElementRef<View>;

  private started = false;

  /**
   * Runs from the logo's (loaded) event, not ngAfterViewInit: before the native view exists,
   * animate() resolves immediately, and the pulse loop would spin without ever yielding,
   * freezing the app on the system splash.
   */
  async play(): Promise<void> {
    const overlay = this.overlay?.nativeElement;
    const logo = this.logo?.nativeElement;
    if (this.started || !overlay || !logo) return;
    this.started = true;

    let ready = false;
    void this.firstPageShown().then(() => (ready = true));

    try {
      for (let pulses = 0; pulses < MIN_PULSES || !ready; pulses++) {
        // Same guard as above: a torn-down view would make each pulse resolve instantly.
        if (!logo.nativeViewProtected) break;
        await this.pulse(logo);
      }
      await Promise.all([
        logo.animate({ scale: { x: 6, y: 6 }, duration: 450, curve: CoreTypes.AnimationCurve.easeIn }),
        overlay.animate({ opacity: 0, delay: 150, duration: 300, curve: CoreTypes.AnimationCurve.easeOut }),
      ]);
    } catch {
      // An animation was cancelled (e.g. the view was torn down); just drop the splash.
    }
    this.visible.set(false);
  }

  private async pulse(logo: View): Promise<void> {
    await logo.animate({ scale: { x: 1.12, y: 1.12 }, duration: 320, curve: CoreTypes.AnimationCurve.easeOut });
    await logo.animate({ scale: { x: 1, y: 1 }, duration: 320, curve: CoreTypes.AnimationCurve.easeIn });
  }

  /** Resolves once the entry guard has landed on its first real page (or after MAX_WAIT_MS). */
  private firstPageShown(): Promise<unknown> {
    if (this.router.navigated) return Promise.resolve();
    const navigated = firstValueFrom(
      this.router.events.pipe(
        filter((e) => e instanceof NavigationEnd),
        take(1),
      ),
    );
    return Promise.race([navigated, new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS))]);
  }
}
