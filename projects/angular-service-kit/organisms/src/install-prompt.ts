import { Component, effect, inject, Injector, input } from '@angular/core';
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
  private readonly injector = inject(Injector);

  constructor() {
    effect(() => {
      const way = this.offer.way();
      if (way !== undefined) {
        // Its code cannot be loaded now: the next start of the app tells about it.
        this.open({ labels: this.labels(), way }).catch(() => undefined);
      }
    });
  }

  private async open(data: InstallDialogData): Promise<void> {
    const [{ openDialogNext }, { InstallDialog }] = await Promise.all([
      import('angular-service-kit/dialog'),
      import('angular-service-kit/organisms/install-dialog'),
    ]);
    await openDialogNext(this.injector, InstallDialog, {
      data,
      closed: () => {
        this.offer.close();
      },
    });
  }
}
