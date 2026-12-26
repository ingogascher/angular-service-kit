import { Component, input } from '@angular/core';

@Component({ selector: 'example-alias-in-template', templateUrl: './alias-in-template.html' })
export class AliasInTemplate {
  readonly customer = input<string>();
}
