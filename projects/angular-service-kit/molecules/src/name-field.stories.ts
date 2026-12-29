import { Component, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular-vite';
import { NameField } from './name-field';

@Component({
  selector: 'kit-name-field-example',
  imports: [NameField],
  template: '<kit-name-field autocomplete="username" label="Name" [field]="name" />',
})
class NameFieldExample {
  protected readonly name = form(signal(''));
}

const meta: Meta<NameField> = {
  title: 'Molecules/Name field',
  component: NameField,
  parameters: { layout: 'padded' },
  decorators: [moduleMetadata({ imports: [NameFieldExample] })],
};

export default meta;

export const Default: StoryObj<NameField> = {
  render: () => ({ template: '<kit-name-field-example />' }),
};
