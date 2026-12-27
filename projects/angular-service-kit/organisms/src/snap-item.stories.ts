import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular-vite';
import { AppShell } from 'angular-service-kit/templates';
import { SnapItem } from './snap-item';
import { SnapList } from './snap-list';

const meta: Meta<SnapItem> = {
  title: 'Organisms/Snap item',
  component: SnapItem,
  decorators: [moduleMetadata({ imports: [AppShell, SnapList] })],
};

export default meta;

/** Its content needs more than the page: the list shows all of it before it goes on. */
export const HigherThanThePage: StoryObj<SnapItem> = {
  render: () => ({
    template: `
      <kit-app-shell>
        <span kitAppName>Name of the app</span>
        <kit-snap-list>
          <kit-snap-item>
            <h2>A long one</h2>
            ${'<p>One of many paragraphs.</p>'.repeat(40)}
            <a href="#end">A link at its end</a>
          </kit-snap-item>
          <kit-snap-item><h2>The next one</h2></kit-snap-item>
        </kit-snap-list>
      </kit-app-shell>
    `,
  }),
};
