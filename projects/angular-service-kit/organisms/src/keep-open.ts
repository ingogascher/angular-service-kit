import { effect, inject } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';

/**
 * Neither Escape nor a click beside the dialog closes it while the server is asked: it does what was asked for anyway, and
 * nobody would see the answer. For the constructor of a part of the dialog.
 */
export function keepOpenWhile(busy: () => boolean): void {
  const dialog = inject(MatDialogRef, { optional: true });
  effect(() => {
    if (dialog !== null) {
      dialog.disableClose = busy();
    }
  });
}
