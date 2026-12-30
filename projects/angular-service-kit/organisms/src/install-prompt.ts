import { Component, effect, inject, Injector, input, PendingTasks } from '@angular/core';
import { DialogEntry } from 'angular-service-kit/dialog/dialog-entry';
import { InstallOffer } from 'angular-service-kit/install';
import type {
  InstallDialogData,
  InstallLabels,
} from 'angular-service-kit/organisms/install-dialog';

/**
 * Tells on the page it stands on how the app gets to the home screen, in a dialog, until somebody has closed it. The dialog
 * is loaded only when there is something to tell. Needs `provideInstallOffer`.
 */
@Component({ selector: 'kit-install-prompt', template: '' })
export class InstallPrompt {
  readonly labels = input.required<InstallLabels>();

  private readonly offer = inject(InstallOffer);
  private readonly entry = inject(DialogEntry);
  private readonly injector = inject(Injector);

  constructor() {
    const tasks = inject(PendingTasks);
    effect(() => {
      const way = this.offer.way();
      if (way !== undefined) {
        const data: InstallDialogData = { labels: this.labels(), way };
        const finish = tasks.add();
        this.open(data)
          .catch(() => undefined) // its code cannot be loaded now: the next start of the app tells about it
          .finally(finish);
      }
    });
  }

  private async open(data: InstallDialogData): Promise<void> {
    const [{ openDialog }, { InstallDialog }] = await Promise.all([
      import('angular-service-kit/dialog'),
      import('angular-service-kit/organisms/install-dialog'),
      this.entry.tidied,
    ]);
    openDialog(this.injector, InstallDialog, {
      data,
      closed: () => {
        this.offer.close();
      },
    });
  }
}
