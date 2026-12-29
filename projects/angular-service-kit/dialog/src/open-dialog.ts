import type { ComponentType } from '@angular/cdk/overlay';
import { DestroyRef, type Injector } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { DialogEntry } from 'angular-service-kit/dialog/dialog-entry';

/** An element of the page or a button of Angular Material. */
export interface Focusable {
  focus(): void;
}

/** What a dialog gets from the component that opens it. */
export interface DialogOrigin {
  /** Found in the dialog under `MAT_DIALOG_DATA`. */
  readonly data?: unknown;
  /** Gets the focus back; needed when what was pressed is gone by then, such as a point of a menu. */
  readonly focusAfterwards?: Focusable;
}

/**
 * Opens a dialog that going back closes. It finds the services of the component that opens it, and closes together with
 * that one, unless it has `disableClose`. Nothing happens while another dialog is open.
 */
export function openDialog(
  opener: Injector,
  content: ComponentType<unknown>,
  { data, focusAfterwards }: DialogOrigin = {},
): void {
  const dialogs = opener.get(MatDialog);
  const life = opener.get(DestroyRef);
  if (life.destroyed || dialogs.openDialogs.length > 0) {
    return;
  }
  const entry = opener.get(DialogEntry);
  entry.add();
  const dialog = dialogs.open(content, {
    data,
    injector: opener,
    restoreFocus: focusAfterwards === undefined,
  });
  const forget = life.onDestroy(() => {
    if (dialog.disableClose !== true) {
      dialog.close();
    }
  });
  dialog.afterClosed().subscribe(() => {
    forget();
    entry.remove();
    focusAfterwards?.focus();
  });
}
