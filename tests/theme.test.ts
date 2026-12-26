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

function configure(colors: Readonly<Record<string, string>>): void {
  writeFileSync(configFile(), JSON.stringify(colors));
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
async function givenTheme(colors: Readonly<Record<string, string>>): Promise<void> {
  configure(colors);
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
