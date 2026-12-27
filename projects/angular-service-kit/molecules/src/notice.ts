import { Component, input } from '@angular/core';

/** A message about the whole page or form; screen readers read it as soon as it appears. */
@Component({
  selector: 'kit-notice',
  template: `
    @if (text(); as message) {
      <p [attr.role]="tone() === 'error' ? 'alert' : 'status'" [class]="tone()">{{ message }}</p>
    }
  `,
  styleUrl: './notice.css',
})
export class Notice {
  /** Without a text nothing is shown. */
  readonly text = input.required<string | undefined>();
  readonly tone = input<'error' | 'hint'>('error');
}
