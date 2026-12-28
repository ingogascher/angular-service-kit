import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular-vite';
import { Carousel } from './carousel';
import { CarouselPage } from './carousel-page';

const page = (text: string) =>
  `<kit-carousel-page><p>${text}</p><p>Swipe or use the arrow keys.</p></kit-carousel-page>`;

const carouselOf = (texts: readonly string[]) => ({
  props: { labels: { name: 'Pictures', previous: 'Previous picture', next: 'Next picture' } },
  template: `<kit-carousel [labels]="labels">${texts.map(page).join('')}</kit-carousel>`,
});

const meta: Meta<Carousel> = {
  title: 'Organisms/Carousel',
  component: Carousel,
  decorators: [moduleMetadata({ imports: [CarouselPage] })],
};

export default meta;

export const Default: StoryObj<Carousel> = {
  render: () => carouselOf(['First', 'Second', 'Third']),
};

export const OnlyOnePage: StoryObj<Carousel> = {
  render: () => carouselOf(['First']),
};
