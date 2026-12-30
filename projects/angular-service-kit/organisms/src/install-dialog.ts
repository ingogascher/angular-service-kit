import { Component, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { InstallOffer, type InstallWay } from 'angular-service-kit/install';
import { DialogActions } from './dialog-actions';

/** The texts of the dialog in the language of the app. */
export interface InstallLabels {
  readonly title: string;
  readonly close: string;
  /** By hand, with the words of the iPhone. */
  readonly iphone: {
    readonly introduction: string;
    readonly share: string;
    /** Where the button is when it is not in sight. */
    readonly shareHidden: string;
    readonly addToHomeScreen: string;
    readonly add: string;
    /** The app on the home screen keeps a storage of its own. */
    readonly signInAgain: string;
  };
  readonly android: {
    readonly introduction: string;
    readonly install: string;
  };
}

export interface InstallDialogData {
  readonly labels: InstallLabels;
  readonly way: InstallWay;
}

/** Tells how the app gets to the home screen: the steps on an iPhone, a button for the question of the browser on Android. */
@Component({
  selector: 'kit-install-dialog',
  imports: [
    DialogActions,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
  ],
  templateUrl: './install-dialog.html',
  styleUrls: ['../../molecules/src/line-icon.css', './dialog.css', './install-dialog.css'],
})
export class InstallDialog {
  private readonly offer = inject(InstallOffer);
  private readonly dialog = inject(MatDialogRef);
  private readonly data = inject<InstallDialogData>(MAT_DIALOG_DATA);
  protected readonly labels: InstallLabels = this.data.labels;
  protected readonly way: InstallWay = this.data.way;
  protected readonly busy = signal(false);

  protected async install(): Promise<void> {
    // A double click comes before the button is locked; the browser opens its question only once.
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    try {
      await this.offer.install();
    } finally {
      this.dialog.close();
    }
  }
}
