import { Component, input } from '@angular/core';

@Component({
  selector: 'example-computed-host-style',
  template: '<p>Total</p>',
  host: { '[style.inline-size.%]': 'percent()' },
})
export class ComputedHostStyle {
  readonly percent = input.required<number>();
}
