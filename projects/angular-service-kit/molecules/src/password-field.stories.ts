import { Component, input, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular-vite';
import { PasswordField } from './password-field';

/** The field belongs to a form, and a form needs a component around it. */
@Component({
  selector: 'kit-password-field-example',
  imports: [PasswordField],
  template: `
    <kit-password-field
      autocomplete="current-password"
      label="Password"
      [hint]="hint()"
      [field]="password"
      [labels]="{ showPassword: 'Show password', hidePassword: 'Hide password' }"
    />
  `,
})
class PasswordFieldExample {
  readonly hint = input<string>();
  protected readonly password = form(signal(''));
}

const meta: Meta<PasswordField> = {
  title: 'Molecules/Password field',
  component: PasswordField,
  parameters: { layout: 'padded' },
  decorators: [moduleMetadata({ imports: [PasswordFieldExample] })],
};

export default meta;

export const Default: StoryObj<PasswordField> = {
  render: () => ({ template: '<kit-password-field-example />' }),
};

export const WithHint: StoryObj<PasswordField> = {
  render: () => ({
    template: `<kit-password-field-example hint="At least 12 characters." />`,
  }),
};
