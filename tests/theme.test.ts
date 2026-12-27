import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { runCommand } from '../projects/angular-service-kit/tools/command.ts';

const COLORS = {
  primary: '#2e7d6b',
  secondary: '#7a5c99',
  tertiary: '#b0413e',
  background: '#20262b',
};
const ROLES = ['primary', 'secondary', 'tertiary', 'background'] as const;

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'theme-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

const configFile = () => join(folder, 'theme.config.json');
const themeFile = () => join(folder, 'theme.generated.css');

function configure(config: Readonly<Record<string, unknown>>): void {
  writeFileSync(configFile(), JSON.stringify(config));
}

/** Runs the command of the kit as an app does. */
async function runTheme(...options: string[]) {
  const errors: string[] = [];
  const exitCode = await runCommand(
    ['theme', '--config', configFile(), '--theme', themeFile(), ...options],
    { log: () => undefined, error: (line) => errors.push(line) },
  );
  return { exitCode, errors: errors.join('\n') };
}

/** The state before a test: a theme file that belongs to these colours. */
async function givenTheme(config: Readonly<Record<string, unknown>>): Promise<void> {
  configure(config);
  const { exitCode, errors } = await runTheme();
  if (exitCode !== 0) {
    throw new Error(errors);
  }
}

/** The value of every colour role for light and dark, as the theme file has it. */
function colorRoles() {
  const theme = readFileSync(themeFile(), 'utf8');
  return ROLES.map((role) => {
    const value = new RegExp(`--mat-sys-${role}: light-dark\\((#\\w+), (#\\w+)\\)`).exec(theme);
    return { role, light: value?.[1], dark: value?.[2] };
  });
}

/** Every value for light and dark in the order of the theme file, also those for a high contrast. */
function allColors() {
  const theme = readFileSync(themeFile(), 'utf8');
  const pairs = [...theme.matchAll(/--mat-sys-([\w-]+): light-dark\((#\w+), (#\w+)\)/g)];
  return {
    light: pairs.map(([, role, light]) => `${role ?? ''} ${light ?? ''}`),
    dark: pairs.map(([, role, , dark]) => `${role ?? ''} ${dark ?? ''}`),
  };
}

/** The value of a token of the theme file, with the tokens it refers to replaced by theirs. */
function token(name: string): string | undefined {
  const theme = readFileSync(themeFile(), 'utf8');
  const value = new RegExp(`--mat-sys-${name}: ([^;]+);`).exec(theme)?.[1];
  const reference = /^var\(--mat-sys-([\w-]+)\)$/.exec(value ?? '')?.[1];
  return reference === undefined ? value : token(reference);
}

/** The standard colours, one left out. */
function colorsWithout(missing: string): Readonly<Record<string, string>> {
  return Object.fromEntries(Object.entries(COLORS).filter(([field]) => field !== missing));
}

test.each([
  { name: 'all colours, other primary', colors: COLORS, other: 'primary', changed: ['primary'] },
  {
    name: 'all colours, other secondary',
    colors: COLORS,
    other: 'secondary',
    changed: ['secondary'],
  },
  { name: 'all colours, other tertiary', colors: COLORS, other: 'tertiary', changed: ['tertiary'] },
  {
    name: 'all colours, other background',
    colors: COLORS,
    other: 'background',
    changed: ['background'],
  },
  {
    name: 'secondary derived from primary',
    colors: colorsWithout('secondary'),
    other: 'primary',
    changed: ['primary', 'secondary'],
  },
  {
    name: 'tertiary derived from primary',
    colors: colorsWithout('tertiary'),
    other: 'primary',
    changed: ['primary', 'tertiary'],
  },
])('001 TC-018: theme from the configuration: $name', async ({ colors, other, changed }) => {
  // given
  await givenTheme(colors);
  const before = colorRoles();
  configure({ ...colors, [other]: '#3355cc' });

  // when
  await runTheme();

  // then
  const after = colorRoles();
  const color: unknown = expect.stringMatching(/^#[0-9a-f]{6}$/);
  expect(after).toEqual(ROLES.map((role) => ({ role, light: color, dark: color })));
  const changedRoles = after.filter(
    ({ light, dark }, index) => light !== before[index]?.light && dark !== before[index]?.dark,
  );
  expect(changedRoles.map(({ role }) => role)).toEqual(changed);
});

test.each([
  { name: 'primary is missing', colors: colorsWithout('primary'), field: 'primary' },
  { name: 'background is missing', colors: colorsWithout('background'), field: 'background' },
  {
    name: 'secondary is not a colour',
    colors: { ...COLORS, secondary: 'gelblich' },
    field: 'secondary',
  },
])('001 TC-019: wrong configuration: $name', async ({ colors, field }) => {
  // given
  const present = '/* the present theme */';
  writeFileSync(themeFile(), present);
  configure(colors);

  // when
  const { exitCode, errors } = await runTheme();

  // then
  expect(exitCode).not.toBe(0);
  expect(errors).toContain(`"${field}"`);
  expect(readFileSync(themeFile(), 'utf8')).toBe(present);
});

test.each([
  { name: 'unchanged', now: COLORS, green: true },
  { name: 'primary changed afterwards', now: { ...COLORS, primary: '#3355cc' }, green: false },
])('001 TC-021: check of the gate: $name', async ({ now, green }) => {
  // given
  await givenTheme(COLORS);
  configure(now);

  // when
  const { exitCode } = await runTheme('--check');

  // then
  expect(exitCode === 0).toBe(green);
});

test('008 TC-001: a background for light and one for dark', async () => {
  // given
  const backgrounds = { light: '#8a6f5e', dark: '#20262b' };
  await givenTheme({ ...COLORS, background: backgrounds.light });
  const { light } = allColors();
  await givenTheme({ ...COLORS, background: backgrounds.dark });
  const { dark } = allColors();
  configure({ ...COLORS, background: backgrounds });

  // when
  await runTheme();

  // then
  expect(allColors()).toEqual({ light, dark });
});

test.each([
  { name: 'dark is missing', background: { light: '#8a6f5e' }, field: 'background.dark' },
  {
    name: 'dark is not a colour',
    background: { light: '#8a6f5e', dark: 'bläulich' },
    field: 'background.dark',
  },
])('008 TC-001: wrong background: $name', async ({ background, field }) => {
  // given
  await givenTheme(COLORS);
  const present = readFileSync(themeFile(), 'utf8');
  configure({ ...COLORS, background });

  // when
  const { exitCode, errors } = await runTheme();

  // then
  expect(exitCode).not.toBe(0);
  expect(errors).toContain(`"${field}"`);
  expect(readFileSync(themeFile(), 'utf8')).toBe(present);
});

const HEADINGS = ['headline-small', 'title-large', 'title-medium'] as const;
const TEXTS = ['body-large', 'label-large'] as const;

test.each([
  {
    name: 'a font of the app',
    font: { family: 'Example Sans', headingWeight: 600 },
    family: '"Example Sans", system-ui, sans-serif',
    headings: ['600', '600', '600'],
  },
  { name: 'no font', font: undefined, family: 'Roboto', headings: ['400', '400', '500'] },
])('008 TC-002: $name', async ({ font, family, headings }) => {
  // given
  configure({ ...COLORS, font });

  // when
  await runTheme();

  // then
  const all = [...HEADINGS, ...TEXTS];
  expect(all.map((style) => token(`${style}-font`))).toEqual(all.map(() => family));
  expect(HEADINGS.map((style) => token(`${style}-weight`))).toEqual(headings);
  expect(TEXTS.map((style) => token(`${style}-weight`))).toEqual(['400', '500']);
});

test('008 TC-002: a weight that is no number', async () => {
  // given
  await givenTheme(COLORS);
  const present = readFileSync(themeFile(), 'utf8');
  configure({ ...COLORS, font: { family: 'Example Sans', headingWeight: 'fett' } });

  // when
  const { exitCode, errors } = await runTheme();

  // then
  expect(exitCode).not.toBe(0);
  expect(errors).toContain('"font.headingWeight"');
  expect(readFileSync(themeFile(), 'utf8')).toBe(present);
});
