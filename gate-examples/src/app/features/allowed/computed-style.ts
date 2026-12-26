import { Component, input } from '@angular/core';

@Component({
  selector: 'example-computed-style',
  templateUrl: './computed-style.html',
  styleUrl: './token-color.css',
})
export class ComputedStyle {
  readonly percent = input.required<number>();
}
