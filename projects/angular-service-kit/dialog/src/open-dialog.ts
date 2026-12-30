import type { ComponentType } from '@angular/cdk/overlay';
import { DestroyRef, type Injector } from '@angular/core';
import { MatDialog, type MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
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
  /** Somebody closed the dialog; not called when it goes together with the component that opened it. */
  readonly closed?: () => void;
}

const kept = new WeakSet<MatDialogRef<unknown>>();

/** From now on only the dialog itself and going back close it, not even the end of the component that opened it. */
export function keepOpen(dialog: MatDialogRef<unknown>): void {
  dialog.disableClose = true;
  kept.add(dialog);
}

/**
 * Opens a dialog that going back closes. It finds the services of the component that opens it, and closes together with
 * that one, unless it was kept with `keepOpen`. Nothing happens while another dialog is open.
 */
export function openDialog(
  opener: Injector,
  content: ComponentType<unknown>,
  { data, focusAfterwards, closed }: DialogOrigin = {},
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
    maxHeight: '100dvh',
    restoreFocus: focusAfterwards === undefined,
  });
  const forget = life.onDestroy(() => {
    if (!kept.has(dialog)) {
      dialog.close();
    }
  });
  dialog.afterClosed().subscribe(() => {
    if (!life.destroyed) {
      closed?.();
    }
    forget();
    entry.remove(() => {
      focusAfterwards?.focus();
    });
  });
}

/** Like `openDialog`, but after a dialog that is open now, for one that nobody asked for just now. */
export async function openDialogNext(
  opener: Injector,
  content: ComponentType<unknown>,
  origin: DialogOrigin = {},
): Promise<void> {
  const entry = opener.get(DialogEntry);
  const dialogs = opener.get(MatDialog);
  await entry.tidied;
  while (dialogs.openDialogs.length > 0) {
    await firstValueFrom(dialogs.afterAllClosed);
    await entry.tidied;
  }
  openDialog(opener, content, origin);
}
