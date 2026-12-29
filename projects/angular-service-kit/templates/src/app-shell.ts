import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  contentChild,
  type ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { MatToolbar } from '@angular/material/toolbar';
import { RouterLink } from '@angular/router';
import { NavigationBar } from 'angular-service-kit/organisms';
import { map } from 'rxjs';

/** From here on the navigation has room beside the page. */
const WIDE = '(min-width: 840px)';

/**
 * The frame of an app: a header above the page, both the header and the navigation stay while the page scrolls. The app
 * fills it through attributes on its own elements: `kitAppIcon`, `kitAppName`, `kitAppActions`, and `kitAppNavigation` on
 * a `NavigationBar`; everything else is the page itself.
 *
 * In a narrow window the navigation is a modal `<dialog>`: the browser keeps the focus in it, gives it back afterwards and
 * lays it above everything. The sidenav of Material scrolls the page in a box of its own and leaves the header uncovered.
 */
@Component({
  selector: 'kit-app-shell',
  imports: [MatIconButton, MatToolbar, NgTemplateOutlet, RouterLink],
  templateUrl: './app-shell.html',
  styleUrls: ['../../molecules/src/line-icon.css', './app-shell.css'],
  host: {
    '(document:keydown.escape)': 'close()',
    '(window:popstate)': 'close()',
  },
})
export class AppShell {
  /** The page icon and name lead to; without it they are no link. */
  readonly home = input<string>();

  private readonly content = contentChild(NavigationBar);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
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

  protected open(): void {
    this.dialog()?.nativeElement.showModal();
  }

  protected close(): void {
    this.dialog()?.nativeElement.close();
  }

  /** The points fill the dialog: what is hit outside of them, the dialog itself, lies beside it. */
  protected closeAfter({ target, currentTarget }: Event): void {
    if (target === currentTarget || (target instanceof Element && target.closest('a') !== null)) {
      this.close();
    }
  }
}
