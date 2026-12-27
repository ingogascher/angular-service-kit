import { Component, computed, input, signal } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { MatIconButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

/** The texts of a field for a password in the language of the app. */
export interface PasswordFieldLabels {
  readonly showPassword: string;
  readonly hidePassword: string;
}

/** A field for a password that can be made readable; the messages of its rules appear below it. */
@Component({
  selector: 'kit-password-field',
  imports: [
    FormField,
    MatError,
    MatFormField,
    MatHint,
    MatIconButton,
    MatInput,
    MatLabel,
    MatSuffix,
  ],
  templateUrl: './password-field.html',
  styleUrls: ['./line-icon.css', './password-field.css'],
})
export class PasswordField {
  readonly field = input.required<FieldTree<string>>();
  readonly label = input.required<string>();
  readonly labels = input.required<PasswordFieldLabels>();
  /** Shown below the field until one of its rules has something to say. */
  readonly hint = input<string>();
  /** Tells password managers which password belongs here. */
  readonly autocomplete = input.required<'current-password' | 'new-password'>();

  protected readonly readable = signal(false);
  protected readonly toggleLabel = computed(() =>
    this.readable() ? this.labels().hidePassword : this.labels().showPassword,
  );

  protected toggleReadable(): void {
    this.readable.update((readable) => !readable);
  }
}
