import {
  afterNextRender,
  Component,
  computed,
  DOCUMENT,
  inject,
  input,
  signal,
} from '@angular/core';

export type Tone = 'error' | 'hint';

/** Screen readers interrupt for an error; a hint waits until they have finished. */
const REGIONS: readonly { readonly role: string; readonly tone: Tone }[] = [
  { role: 'alert', tone: 'error' },
  { role: 'status', tone: 'hint' },
];

/**
 * A message about the whole page or form. Screen readers read what changes inside a region they already know, not a
 * region that appears together with its text. The regions are therefore always there, and the first text follows one
 * frame after them.
 */
@Component({
  selector: 'kit-notice',
  template: `
    @for (region of regions; track region.role) {
      <div [attr.role]="region.role">
        @if (region.tone === tone() && text() !== undefined) {
          <p [class]="region.tone">{{ announced() }}</p>
        }
      </div>
    }
  `,
  styleUrl: './notice.css',
  host: { '[class.silent]': 'text() === undefined' },
})
export class Notice {
  /** Without a text nothing is shown; an empty one keeps the place, so that the same text can be read once more. */
  readonly text = input.required<string | undefined>();
  readonly tone = input<Tone>('error');

  protected readonly regions = REGIONS;
  private readonly known = signal(false);
  protected readonly announced = computed(() => (this.known() ? this.text() : ''));

  constructor() {
    const window = inject(DOCUMENT).defaultView;
    afterNextRender(() => {
      window?.requestAnimationFrame(() => {
        this.known.set(true);
      });
    });
  }
}
