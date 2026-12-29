import { Component, input } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

/** A field for the name of an account, which keyboards must not correct; the messages of its rules appear below it. */
@Component({
  selector: 'kit-name-field',
  imports: [FormField, MatError, MatFormField, MatInput, MatLabel],
  template: `
    <mat-form-field hideRequiredMarker subscriptSizing="dynamic">
      <mat-label>{{ label() }}</mat-label>
      <input
        matInput
        autocapitalize="none"
        spellcheck="false"
        [attr.autocomplete]="autocomplete()"
        [formField]="field()"
      />
      @for (error of field()().errors(); track error) {
        <mat-error>{{ error.message }}</mat-error>
      }
    </mat-form-field>
  `,
  styleUrl: './name-field.css',
})
export class NameField {
  readonly field = input.required<FieldTree<string>>();
  readonly label = input.required<string>();
  /** `username`: the own name, which password managers fill in; `off`: that of somebody else. */
  readonly autocomplete = input.required<'username' | 'off'>();
}
