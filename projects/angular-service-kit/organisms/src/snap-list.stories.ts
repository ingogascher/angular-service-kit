import {
  componentWrapperDecorator,
  type Meta,
  moduleMetadata,
  type StoryObj,
} from '@storybook/angular-vite';
import { SnapItem } from './snap-item';
import { SnapList } from './snap-list';

const meta: Meta<SnapList> = {
  title: 'Organisms/Snap list',
  component: SnapList,
  decorators: [
    moduleMetadata({ imports: [SnapItem] }),
    componentWrapperDecorator(
      (story) => `<div style="position: relative; block-size: 100dvh">${story}</div>`,
    ),
  ],
};

export default meta;

const pageWith = (entries: string) => ({
  template: `
      <kit-snap-list>${entries}</kit-snap-list>
  `,
});

const entry = (name: string) => `
  <kit-snap-item>
    <h2>${name}</h2>
    <p>It fills the page. <a href="#${name}">A link in it</a></p>
  </kit-snap-item>
`;

export const Default: StoryObj<SnapList> = {
  render: () => pageWith(['First', 'Second', 'Third'].map(entry).join('')),
};

export const OnlyOneEntry: StoryObj<SnapList> = {
  render: () => pageWith(entry('First')),
};
