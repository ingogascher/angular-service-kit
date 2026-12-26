import { expect, test } from 'vitest';
import { checkBoundaries, checkFiles, examplesIn } from './gate/example-app.ts';

const FORBIDDEN = 'src/app/features/forbidden';

test.each([
  { name: 'missing value of an index', file: 'unchecked-index.counterexample.ts', rule: 'TS2532' },
  {
    name: 'type error in a template',
    file: 'template-type-error.counterexample.html',
    checked: 'template-type-error.counterexample.ts',
    rule: 'TS2322',
  },
  {
    name: 'image without a text alternative',
    file: 'missing-alt-text.counterexample.html',
    rule: '@angular-eslint/template/alt-text',
  },
  {
    name: 'preview API',
    file: 'preview-api.counterexample.ts',
    rule: '@angular-eslint/no-developer-preview',
  },
  {
    name: 'experimental API',
    file: 'experimental-api.counterexample.ts',
    rule: '@angular-eslint/no-experimental',
  },
  {
    name: 'any',
    file: 'explicit-any.counterexample.ts',
    rule: '@typescript-eslint/no-explicit-any',
  },
  {
    name: '$any() in a template',
    file: 'any-in-template.counterexample.html',
    rule: '@angular-eslint/template/no-any',
  },
  {
    name: 'non-null assertion',
    file: 'non-null-assertion.counterexample.ts',
    rule: '@typescript-eslint/no-non-null-assertion',
  },
  {
    name: 'type assertion',
    file: 'type-assertion.counterexample.ts',
    rule: '@typescript-eslint/consistent-type-assertions',
  },
  {
    name: 'type assertion in a test',
    file: 'type-assertion-in-test.counterexample.spec.ts',
    rule: '@typescript-eslint/consistent-type-assertions',
  },
  {
    name: '@ts-ignore',
    file: 'ts-ignore.counterexample.ts',
    rule: '@typescript-eslint/ban-ts-comment',
  },
  {
    name: '@ts-expect-error',
    file: 'ts-expect-error.counterexample.ts',
    rule: '@typescript-eslint/ban-ts-comment',
  },
  {
    name: 'rule switched off without a reason in code',
    file: 'disable-without-reason.counterexample.ts',
    rule: '@eslint-community/eslint-comments/require-description',
  },
  {
    name: 'rule switched off without a reason in a template',
    file: 'disable-without-reason.counterexample.html',
    rule: '@eslint-community/eslint-comments/require-description',
  },
  {
    name: 'rule switched off without a reason in a style',
    file: 'disable-without-reason.counterexample.css',
    rule: '--report-descriptionless-disables',
  },
  {
    name: 'bypassSecurityTrustHtml',
    file: 'sanitizer-bypass.counterexample.ts',
    rule: 'no-restricted-syntax',
  },
  { name: 'hex colour', file: 'hex-color.counterexample.css', rule: 'color-no-hex' },
  { name: 'rgb()', file: 'rgb-color.counterexample.css', rule: 'function-disallowed-list' },
  { name: 'named colour', file: 'named-color.counterexample.css', rule: 'color-named' },
  { name: '!important', file: 'important.counterexample.css', rule: 'declaration-no-important' },
  {
    name: '::ng-deep',
    file: 'ng-deep.counterexample.css',
    rule: 'selector-pseudo-element-disallowed-list',
  },
  {
    name: 'fixed style in a template',
    file: 'fixed-style.counterexample.html',
    rule: '@angular-eslint/template/no-inline-styles',
  },
  {
    name: 'constant in a style binding',
    file: 'constant-style-binding.counterexample.html',
    rule: '@angular-eslint/template/no-inline-styles',
  },
  {
    name: 'style element in a template',
    file: 'style-element.counterexample.html',
    rule: 'angular-service-kit/no-style-element',
  },
  {
    name: 'style in a component',
    file: 'component-style.counterexample.ts',
    rule: '@angular-eslint/component-max-inline-declarations',
  },
  {
    name: 'style on the host of a component',
    file: 'host-style.counterexample.ts',
    rule: 'no-restricted-syntax',
  },
  {
    name: 'constant in a style binding of the host',
    file: 'host-style-property.counterexample.ts',
    rule: 'angular-service-kit/no-fixed-host-style',
  },
  {
    name: 'constant style object of the host',
    file: 'host-style-object.counterexample.ts',
    rule: 'angular-service-kit/no-fixed-host-style',
  },
  {
    name: 'component with a style file that is not CSS',
    file: 'style-syntax.counterexample.ts',
    rule: 'no-restricted-syntax',
  },
  {
    name: 'component with a list of style files, one of them not CSS',
    file: 'style-syntax-list.counterexample.ts',
    rule: 'no-restricted-syntax',
  },
  {
    name: 'style file that is not CSS and belongs to no component',
    file: 'style-syntax.counterexample.scss',
    rule: 'angular-service-kit/only-css',
  },
])('001 TC-025: the check is red and names file and rule: $name', async (example) => {
  // given
  const { file, checked = file, rule } = example;

  // when
  const findings = await checkFiles([`${FORBIDDEN}/${checked}`]);

  // then
  expect(findings).toContainEqual({ file: `${FORBIDDEN}/${file}`, rule });
});

test.each([
  { name: 'as const', files: ['const-assertion.ts'] },
  { name: 'renamed import', files: ['renamed-import.ts'] },
  { name: 'as in a template', files: ['alias-in-template.ts', 'alias-in-template.html'] },
  {
    name: 'rule switched off with a reason',
    files: ['disable-with-reason.ts', 'disable-with-reason.html', 'disable-with-reason.css'],
  },
  { name: 'colour from the theme, style in a style file', files: ['token-color.css'] },
  { name: 'colour value in the theme file', files: ['theme.generated.css'] },
  { name: 'computed value in a binding', files: ['computed-style.ts', 'computed-style.html'] },
  { name: 'computed value in a style binding of the host', files: ['computed-host-style.ts'] },
  { name: 'style of the host from a constant', files: ['constant-host-style.ts'] },
])('001 TC-026: the check stays green: $name', async ({ files }) => {
  // given
  const examples = files.map((file) => `src/app/features/allowed/${file}`);

  // when
  const findings = await checkFiles(examples);

  // then
  expect(examplesIn('src/app/features/allowed')).toEqual(expect.arrayContaining(examples));
  expect(findings).toEqual([]);
});

test.each([
  {
    name: 'slice imports from the shared part',
    file: 'src/app/features/orders/order-total.ts',
    imports: 'src/app/shared/money/format-money.ts',
    rules: [],
  },
  {
    name: 'slice imports from another slice',
    file: 'src/app/features/customers/customer-orders.counterexample.ts',
    imports: 'src/app/features/orders/order-total.ts',
    rules: ['slices-are-independent'],
  },
  {
    name: 'organism imports an atom',
    file: 'src/app/ui/organisms/price-list.ts',
    imports: 'src/app/ui/atoms/price-tag.ts',
    rules: [],
  },
  {
    name: 'atom imports an organism',
    file: 'src/app/ui/atoms/price-overview.counterexample.ts',
    imports: 'src/app/ui/organisms/price-list.ts',
    rules: ['atomic-design-atoms'],
  },
])('001 TC-027: $name', async ({ file, imports, rules }) => {
  // given: gate-examples/, a small app with slices and stages

  // when
  const findings = await checkBoundaries({ file, imports });

  // then
  expect(findings.filter((finding) => finding.file === file).map(({ rule }) => rule)).toEqual(
    rules,
  );
});
