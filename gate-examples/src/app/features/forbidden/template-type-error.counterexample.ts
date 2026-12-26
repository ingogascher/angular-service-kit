import { Component, input } from '@angular/core';

@Component({ selector: 'example-amount', template: '{{ amount() }}' })
export class Amount {
  readonly amount = input.required<number>();
}

@Component({
  selector: 'example-template-type-error',
  imports: [Amount],
  templateUrl: './template-type-error.counterexample.html',
})
export class TemplateTypeError {
  protected readonly title = 'twelve';
}
