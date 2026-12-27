import { Component, signal } from '@angular/core';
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
      [field]="password"
      [labels]="{ showPassword: 'Show password', hidePassword: 'Hide password' }"
    />
  `,
})
class PasswordFieldExample {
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
