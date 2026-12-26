// The ESLint settings of the kit for code, templates and tests: the strictest stable rule sets of typescript-eslint and
// angular-eslint, plus the bans on every way around the type checker, the sanitizer and the rules themselves.
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import js from '@eslint/js';
import angular from 'angular-eslint';
import type { Linter, Rule } from 'eslint';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const MAX_CYCLOMATIC_COMPLEXITY = 10;
const MAX_NESTING_DEPTH = 3;
const MAX_TEMPLATE_LINES = 15;

const TYPESCRIPT = ['**/*.ts', '**/*.mts'];
const TYPESCRIPT_AND_TEMPLATES = [...TYPESCRIPT, '**/*.html'];
const PLAIN_JAVASCRIPT = ['**/*.js', '**/*.mjs', '**/*.cjs'];
/** Settings of tools in the root of an app, outside of every tsconfig.json. */
const ROOT_SETTINGS = ['*.js', '*.mjs', '*.ts', '*.mts'];

const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const STYLE_ELEMENT = /<style[\s>]/gi;
/** Keeps the positions of what follows. */
const blank = (text: string) => ' '.repeat(text.length);

const SANITIZER_BYPASS = {
  selector:
    ':matches(MemberExpression > Identifier.property, MemberExpression > Literal.property, ObjectPattern > Property > Identifier.key)' +
    ':matches([name=/^bypassSecurityTrust/], [value=/^bypassSecurityTrust/])',
  message:
    'bypassSecurityTrust… switches off the sanitizer of Angular; bind the value and let Angular sanitize it.',
};
const HOST_STYLE = {
  selector:
    "Decorator[expression.callee.name=/^(Component|Directive)$/] Property[key.name='host'] > ObjectExpression > " +
    "Property:matches([key.name='style'], [key.value='style'])",
  message: 'A fixed style belongs into the style file of the component.',
};
/** The parser of the templates takes `<style>` out before any rule sees it, so this rule reads the source. */
const noStyleElement: Rule.RuleModule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      styleElement: 'Styles belong into the style file of the component, not into the template.',
    },
  },
  create: (context) => ({
    Program() {
      const { sourceCode } = context;
      const template = sourceCode.getText().replace(HTML_COMMENT, blank);
      for (const { index } of template.matchAll(STYLE_ELEMENT)) {
        context.report({ loc: sourceCode.getLocFromIndex(index), messageId: 'styleElement' });
      }
    },
  }),
};

/** What differs from app to app. */
export interface EslintOptions {
  /** The root of the app, `import.meta.dirname` in its eslint.config.js. */
  readonly tsconfigRootDir: string;
  /** The prefix of the selectors, as in angular.json. */
  readonly prefix: string;
}

function typescriptConfig({ tsconfigRootDir, prefix }: EslintOptions): Linter.Config[] {
  return defineConfig({
    files: TYPESCRIPT,
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      angular.configs.tsRecommended,
    ],
    // Templates inside of a component are checked like template files.
    processor: angular.createProcessor(),
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ROOT_SETTINGS },
        tsconfigRootDir,
      },
    },
    rules: {
      complexity: ['error', MAX_CYCLOMATIC_COMPLEXITY],
      'max-depth': ['error', MAX_NESTING_DEPTH],
      'no-restricted-syntax': ['error', SANITIZER_BYPASS, HOST_STYLE],

      // An assertion replaces a check; `as const` stays allowed.
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-check': false, 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      // A component or a service may consist of its decorator alone.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],

      '@angular-eslint/component-max-inline-declarations': [
        'error',
        { template: MAX_TEMPLATE_LINES, styles: 0, animations: 0 },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix, style: 'kebab-case' },
      ],
      '@angular-eslint/computed-must-return': 'error',
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix, style: 'camelCase' },
      ],
      '@angular-eslint/no-developer-preview': 'error',
      '@angular-eslint/no-experimental': 'error',
      '@angular-eslint/no-lifecycle-call': 'error',
      '@angular-eslint/no-uncalled-signals': 'error',
      '@angular-eslint/prefer-host-metadata-property': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      '@angular-eslint/prefer-output-readonly': 'error',
      '@angular-eslint/prefer-service-decorator': 'error',
      '@angular-eslint/prefer-signal-model': 'error',
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/relative-url-prefix': 'error',
    },
  });
}

function templateConfig(): Linter.Config[] {
  return defineConfig({
    files: ['**/*.html'],
    plugins: { 'angular-service-kit': { rules: { 'no-style-element': noStyleElement } } },
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      'angular-service-kit/no-style-element': 'error',
      '@angular-eslint/template/button-has-type': 'error',
      '@angular-eslint/template/no-any': 'error',
      '@angular-eslint/template/no-duplicate-attributes': 'error',
      '@angular-eslint/template/no-inline-styles': [
        'error',
        { allowBindToStyle: 'dynamic', allowNgStyle: false },
      ],
      '@angular-eslint/template/no-non-null-assertion': 'error',
      '@angular-eslint/template/no-positive-tabindex': 'error',
      '@angular-eslint/template/prefer-class-binding': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
    },
  });
}

/** Switching a rule off names the rule and the reason: `eslint-disable-next-line <rule> -- <reason>`. */
function disableConfig(): Linter.Config[] {
  return defineConfig({
    files: TYPESCRIPT_AND_TEMPLATES,
    extends: [comments.recommended],
    rules: {
      '@eslint-community/eslint-comments/require-description': [
        'error',
        { ignore: ['eslint-enable'] },
      ],
    },
  });
}

/** The settings of an app; its eslint.config.js only exports the result. */
export function createEslintConfig(options: EslintOptions): Linter.Config[] {
  return defineConfig(
    {
      ignores: ['**/dist/', '**/coverage/', '**/storybook-static/', '**/.angular/', '**/out-tsc/'],
    },
    {
      linterOptions: { reportUnusedDisableDirectives: 'error', reportUnusedInlineConfigs: 'error' },
    },
    { files: PLAIN_JAVASCRIPT, extends: [js.configs.recommended] },
    typescriptConfig(options),
    templateConfig(),
    disableConfig(),
  );
}
