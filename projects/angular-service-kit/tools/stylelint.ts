// The stylelint settings of the kit. Colours only through the tokens of the theme; the generated theme file is the one
// place for colour values.
import { fileURLToPath } from 'node:url';
import stylelint, { type Config, type Rule } from 'stylelint';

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

const ONLY_CSS = 'angular-service-kit/only-css';
const onlyCssMessages = stylelint.utils.ruleMessages(ONLY_CSS, {
  rejected: 'Styles are written in CSS; the gate checks no other syntax.',
});
/** Every other rule reads CSS alone: a file in another syntax would only seem to be checked. */
const onlyCss: Rule = Object.assign(
  (): ReturnType<Rule> => (root, result) => {
    if (root.source?.input.file?.endsWith('.css') === false) {
      stylelint.utils.report({
        ruleName: ONLY_CSS,
        result,
        node: root,
        message: onlyCssMessages.rejected,
        index: 0,
        endIndex: 0,
      });
    }
  },
  { ruleName: ONLY_CSS, messages: onlyCssMessages },
);

const config: Config = {
  // Resolved from the kit: an app does not install it itself.
  extends: [fileURLToPath(import.meta.resolve('stylelint-config-standard'))],
  plugins: [stylelint.createPlugin(ONLY_CSS, onlyCss)],
  ignoreFiles: ['**/dist/**', '**/coverage/**', '**/storybook-static/**', '**/.angular/**'],
  defaultSeverity: 'error',
  reportDescriptionlessDisables: true,
  reportInvalidScopeDisables: true,
  reportNeedlessDisables: true,
  reportUnscopedDisables: true,
  rules: {
    [ONLY_CSS]: true,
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
