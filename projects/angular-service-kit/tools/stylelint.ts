// The stylelint settings of the kit. Colours only through the tokens of the theme; the generated theme file is the one
// place for colour values.
import { fileURLToPath } from 'node:url';
import type { Config } from 'stylelint';

const COLOR_FUNCTIONS = [
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
  'device-cmyk',
];

const config: Config = {
  // Resolved from the kit: an app does not install it itself.
  extends: [fileURLToPath(import.meta.resolve('stylelint-config-standard'))],
  ignoreFiles: ['**/dist/**', '**/coverage/**', '**/storybook-static/**', '**/.angular/**'],
  defaultSeverity: 'error',
  reportDescriptionlessDisables: true,
  reportInvalidScopeDisables: true,
  reportNeedlessDisables: true,
  reportUnscopedDisables: true,
  rules: {
    'color-named': 'never',
    'color-no-hex': true,
    'function-disallowed-list': COLOR_FUNCTIONS,
    'declaration-no-important': true,
    'import-notation': 'string',
    'selector-pseudo-element-disallowed-list': ['ng-deep'],
  },
  overrides: [
    {
      files: ['**/theme.generated.css'],
      rules: {
        'color-no-hex': null,
        'color-hex-length': null,
        'custom-property-empty-line-before': null,
        'comment-empty-line-before': null,
        'declaration-empty-line-before': null,
        'no-duplicate-selectors': null,
        'value-keyword-case': null,
      },
    },
  ],
};

export default config;
