import { Component, input } from '@angular/core';

const PERCENT = 'percent()';

@Component({
  selector: 'example-constant-host-style',
  template: '<p>Total</p>',
  host: { '[style.inline-size.%]': PERCENT },
})
export class ConstantHostStyle {
  readonly percent = input.required<number>();
}
