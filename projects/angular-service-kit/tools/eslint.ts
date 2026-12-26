import type { Linter } from 'eslint';

/** What differs from app to app. */
export interface EslintOptions {
  /** The root of the app, `import.meta.dirname` in its eslint.config.js. */
  readonly tsconfigRootDir: string;
  /** The prefix of the selectors, as in angular.json. */
  readonly prefix: string;
}

/** The settings of an app; its eslint.config.js only exports the result. */
export function createEslintConfig(options: EslintOptions): Linter.Config[] {
  throw new Error(`not implemented: ${options.prefix}`);
}
