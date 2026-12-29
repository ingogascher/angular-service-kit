import { Component, input, output } from '@angular/core';
import { MatButton, type MatButtonAppearance } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

/** A button that is locked and shows progress while its work is running; it keeps the keyboard focus meanwhile. */
@Component({
  selector: 'kit-busy-button',
  imports: [MatButton, MatProgressSpinner],
  templateUrl: './busy-button.html',
  styleUrl: './busy-button.css',
})
export class BusyButton {
  readonly text = input.required<string>();
  readonly busy = input.required<boolean>();
  readonly appearance = input<MatButtonAppearance>('filled');
  /** There is nothing to do with it yet. */
  readonly disabled = input(false);
  /** `submit` sends the form around the button. */
  readonly type = input<'button' | 'submit'>('button');
  /** The button was pressed while nothing was running. */
  readonly pressed = output();

  protected press(event: Event): void {
    if (this.busy()) {
      event.preventDefault();
    } else {
      this.pressed.emit();
    }
  }
}
