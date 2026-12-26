import type { IConfiguration } from 'dependency-cruiser';

/** The boundaries of an app and of a component library. */
const config: IConfiguration = {
  get forbidden(): never {
    throw new Error('not implemented');
  },
  get options(): never {
    throw new Error('not implemented');
  },
};

export default config;
