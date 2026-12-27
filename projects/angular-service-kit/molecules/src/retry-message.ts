import { Component, input, output } from '@angular/core';
import { BusyButton } from './busy-button';
import { Notice } from './notice';

/** The texts of the message in the language of the app. */
export interface RetryLabels {
  readonly message: string;
  readonly retry: string;
}

/** Says that something did not work and offers to try it again. During the attempt the message is empty, so that it is read again. */
@Component({
  selector: 'kit-retry-message',
  imports: [BusyButton, Notice],
  template: `
    <kit-notice [text]="busy() ? '' : labels().message" />
    <kit-busy-button [text]="labels().retry" [busy]="busy()" (pressed)="retry.emit()" />
  `,
  styleUrl: './retry-message.css',
})
export class RetryMessage {
  readonly labels = input.required<RetryLabels>();
  /** The next attempt is running. */
  readonly busy = input(false);
  readonly retry = output();
}
