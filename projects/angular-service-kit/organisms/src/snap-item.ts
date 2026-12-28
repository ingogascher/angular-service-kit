import { Component, ElementRef, inject } from '@angular/core';

/** One entry of a `SnapList`: at least as high as the list, higher if its content is. */
@Component({
  selector: 'kit-snap-item',
  template: '<ng-content />',
  styleUrls: ['./snap-stop.css', './snap-item.css'],
})
export class SnapItem {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
