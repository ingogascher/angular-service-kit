import type { Preview } from '@storybook/angular-vite';
import './theme.generated.css';
import '../projects/angular-service-kit/styles/styles.css';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
  },
};

export default preview;
