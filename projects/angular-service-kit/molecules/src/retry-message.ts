import { Component, input, output } from '@angular/core';

/** The texts of the message in the language of the app. */
export interface RetryLabels {
  readonly message: string;
  readonly retry: string;
}

/** Says that something did not work and offers to try it again. */
@Component({
  selector: 'kit-retry-message',
  template: '',
})
export class RetryMessage {
  readonly labels = input.required<RetryLabels>();
  /** The next attempt is running. */
  readonly busy = input(false);
  readonly retry = output();
}
