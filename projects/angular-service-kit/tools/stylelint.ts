import type { Config } from 'stylelint';

/** The stylelint settings of the kit. */
const config: Config = {
  get rules(): never {
    throw new Error('not implemented');
  },
};

export default config;
