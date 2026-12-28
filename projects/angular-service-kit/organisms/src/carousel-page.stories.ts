import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular-vite';
import { Carousel } from './carousel';
import { CarouselPage } from './carousel-page';

const meta: Meta<CarouselPage> = {
  title: 'Organisms/Carousel page',
  component: CarouselPage,
  decorators: [moduleMetadata({ imports: [Carousel] })],
};

export default meta;

/** Pages may differ in height: all of them get the height of the highest one. */
export const OfDifferentHeight: StoryObj<CarouselPage> = {
  render: () => ({
    props: { labels: { name: 'Notes', previous: 'Previous note', next: 'Next note' } },
    template: `
        <kit-carousel [labels]="labels">
          <kit-carousel-page><h2>A long note</h2>${'<p>One of its paragraphs.</p>'.repeat(5)}</kit-carousel-page>
          <kit-carousel-page><h2>A short note</h2></kit-carousel-page>
        </kit-carousel>
    `,
  }),
};
