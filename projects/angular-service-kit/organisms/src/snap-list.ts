import { Component, output } from '@angular/core';

export { SnapItem } from './snap-item';

/** Entries that fill the page one at a time and snap into place. */
@Component({
  selector: 'kit-snap-list',
  template: '<ng-content />',
  styleUrl: './snap-list.css',
})
export class SnapList {
  /** The place of the entry in the middle of the list, counted from 0: at the start and whenever it changes. */
  readonly shown = output<number>();
}
