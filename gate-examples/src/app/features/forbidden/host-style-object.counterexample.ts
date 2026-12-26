import { Component } from '@angular/core';

@Component({
  selector: 'example-host-style-object',
  template: '<p>Total</p>',
  host: { '[style]': `{ margin: '0' }` },
})
export class HostStyleObject {}
