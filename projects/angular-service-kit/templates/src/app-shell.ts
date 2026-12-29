import { Dialog, type DialogRef } from '@angular/cdk/dialog';
import { BreakpointObserver } from '@angular/cdk/layout';
import { createGlobalPositionStrategy, createNoopScrollStrategy } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  inject,
  Injector,
  input,
  signal,
  type TemplateRef,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { MatToolbar } from '@angular/material/toolbar';
import { RouterLink } from '@angular/router';
import { DialogEntry } from 'angular-service-kit/dialog/dialog-entry';
import { NavigationBar } from 'angular-service-kit/organisms';
import { map } from 'rxjs';

/** From here on the navigation has room beside the page. */
const WIDE = '(min-width: 840px)';

/**
 * The frame of an app: a header above the page, both the header and the navigation stay while the page scrolls. The app
 * fills it through attributes on its own elements: `kitAppIcon`, `kitAppName`, `kitAppActions`, and `kitAppNavigation` on
 * a `NavigationBar`; everything else is the page itself.
 *
 * In a narrow window the navigation is a dialog. The sidenav of Material scrolls the page in a box of its own and leaves the
 * header uncovered.
 */
@Component({
  selector: 'kit-app-shell',
  imports: [MatIconButton, MatToolbar, NgTemplateOutlet, RouterLink],
  templateUrl: './app-shell.html',
  styleUrls: ['../../molecules/src/line-icon.css', './app-shell.css'],
})
export class AppShell {
  /** The page icon and name lead to; without it they are no link. */
  readonly home = input<string>();

  private readonly content = contentChild(NavigationBar);
  private readonly dialog = inject(Dialog);
  private readonly injector = inject(Injector);
  private readonly opened = signal<DialogRef | undefined>(undefined);
  /** The navigation, if it has a point for the person. */
  protected readonly navigation = computed(() => {
    const navigation = this.content();
    return navigation?.isEmpty() === false ? navigation : undefined;
  });
  protected readonly isWide = toSignal(
    inject(BreakpointObserver)
      .observe(WIDE)
      .pipe(map(({ matches }) => matches)),
    { requireSync: true },
  );

  constructor() {
    inject(DialogEntry).tidyUp();
    effect(() => {
      const opened = this.opened();
      if (opened !== undefined && (this.isWide() || this.navigation() === undefined)) {
        opened.close();
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.close();
    });
  }

  protected open(navigation: TemplateRef<unknown>, ariaLabel: string): void {
    this.opened.set(
      this.dialog.open(navigation, {
        ariaLabel,
        positionStrategy: createGlobalPositionStrategy(this.injector).start().top(),
        // Blocked by the CDK, the page would stand at 0 for whoever keeps its place when a point is chosen.
        scrollStrategy: createNoopScrollStrategy(),
      }),
    );
  }

  protected closeAfter({ target }: Event): void {
    if (target instanceof Element && target.closest('a') !== null) {
      this.close();
    }
  }

  private close(): void {
    this.opened()?.close();
  }
}
