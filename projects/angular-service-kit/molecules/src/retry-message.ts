import { Component, input, output } from '@angular/core';
import { BusyButton } from './busy-button';
import { Notice, type Tone } from './notice';

/** The texts of the message in the language of the app. */
export interface RetryLabels {
  readonly message: string;
  readonly retry: string;
}

/** Says that something did not work, or that there is nothing at the moment, and offers to try it again. During the attempt the message is empty, so that it is read again. */
@Component({
  selector: 'kit-retry-message',
  imports: [BusyButton, Notice],
  template: `
    <kit-notice [text]="busy() ? '' : labels().message" [tone]="tone()" />
    <kit-busy-button [text]="labels().retry" [busy]="busy()" (pressed)="retry.emit()" />
  `,
  styleUrl: './retry-message.css',
})
export class RetryMessage {
  readonly labels = input.required<RetryLabels>();
  /** Nothing went wrong: a hint. */
  readonly tone = input<Tone>('error');
  /** The next attempt is running. */
  readonly busy = input(false);
  readonly retry = output();
}
