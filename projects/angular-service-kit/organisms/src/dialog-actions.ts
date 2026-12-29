import { Component, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialogActions, MatDialogClose } from '@angular/material/dialog';
import { BusyButton } from 'angular-service-kit/molecules';
import { keepOpenWhile } from './keep-open';

/** The end of a dialog that does something: leaving it as it is, or doing it. */
@Component({
  selector: 'kit-dialog-actions',
  imports: [BusyButton, MatButton, MatDialogActions, MatDialogClose],
  template: `
    <mat-dialog-actions align="end">
      <button matButton type="button" mat-dialog-close [disabled]="busy()">{{ cancel() }}</button>
      <kit-busy-button
        [type]="type()"
        [text]="text()"
        [busy]="busy()"
        [disabled]="disabled()"
        (pressed)="pressed.emit()"
      />
    </mat-dialog-actions>
  `,
  styleUrl: './dialog-actions.css',
})
export class DialogActions {
  readonly cancel = input.required<string>();
  readonly text = input.required<string>();
  readonly busy = input.required<boolean>();
  readonly disabled = input(false);
  /** `submit` sends the form around it. */
  readonly type = input<'button' | 'submit'>('button');
  readonly pressed = output();

  constructor() {
    keepOpenWhile(this.busy);
  }
}
