import { Component, ElementRef, inject, signal } from '@angular/core';

/** One page of a `Carousel`, as wide as the carousel; those that are not shown are out of reach of keyboard and screen reader. */
@Component({
  selector: 'kit-carousel-page',
  template: '<ng-content />',
  styleUrls: ['./snap-stop.css', './carousel-page.css'],
  host: { '[inert]': '!shown()' },
})
export class CarouselPage {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Set by the carousel. */
  readonly shown = signal(false);
}
