import { Component, input } from '@angular/core';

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

/** Tells on the page it stands on how the app gets to the home screen, in a dialog, until somebody has closed it. */
@Component({ selector: 'kit-install-prompt', template: '' })
export class InstallPrompt {
  readonly labels = input.required<InstallLabels>();
}
