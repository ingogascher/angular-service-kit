// The theme file of an app: every Material system token for light and dark, generated from the colours and the font in
// its configuration. The colours are calculated by Angular Material's own schematic `theme-color`, so they are the ones
// Material ships for this version. The schematic runs as a dry run: it reports the file instead of writing it.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { NodeWorkflow } from '@angular-devkit/schematics/tools';
import { isJsonObject, type JsonObject, parseJsonObject } from './json.ts';

const OPTIONAL_COLORS = ['secondary', 'tertiary'] as const;
const FIELDS: readonly string[] = ['primary', 'background', ...OPTIONAL_COLORS, 'font'];
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** A name the style sheet can put into quotation marks. */
const FONT_FAMILY = /^[\w -]+$/;
const FALLBACK_FONTS = 'system-ui, sans-serif';
const HEAVIEST = 1000;

const COLOR_PAIR = /light-dark\((#\w+), (#\w+)\)/g;
const FONT_TOKEN = /(--mat-sys-(?:brand|plain)-font-family: )[^;]+;/g;
const HEADING_WEIGHT_TOKEN = /(--mat-sys-(?:display|headline|title)-\w+-weight: )[^;]+;/g;

type OptionalColor = (typeof OPTIONAL_COLORS)[number];

/** The colours of an app for one appearance; a colour left out is derived from the primary colour. */
type Colors = Readonly<
  Record<'primary' | 'background', string> & Partial<Record<OptionalColor, string>>
>;

/** The font of an app instead of Roboto; without a weight the headings keep the one of Material. */
interface Font {
  readonly family: string;
  readonly headingWeight: number | undefined;
}

interface ThemeConfig {
  readonly light: Colors;
  readonly dark: Colors;
  readonly font: Font | undefined;
}

/** Where the configuration of an app lies and where its theme file belongs. */
export interface ThemeFiles {
  readonly config: string;
  readonly theme: string;
}

function parseColor(field: string, value: unknown, source: string): string {
  if (value === undefined) {
    throw new Error(`${source}: "${field}" is missing`);
  }
  if (typeof value !== 'string' || !HEX_COLOR.test(value)) {
    throw new Error(`${source}: "${field}" is not a colour, expected a hex value like "#336699"`);
  }
  return value;
}

function refuseUnknown(values: JsonObject, known: readonly string[], source: string): void {
  const unknownField = Object.keys(values).find((field) => !known.includes(field));
  if (unknownField !== undefined) {
    throw new Error(`${source}: "${unknownField}" is unknown, expected ${known.join(', ')}`);
  }
}

/** One background for both appearances, or `{ "light": …, "dark": … }`. */
function parseBackgrounds(value: unknown, source: string): Record<'light' | 'dark', string> {
  if (!isJsonObject(value)) {
    const background = parseColor('background', value, source);
    return { light: background, dark: background };
  }
  refuseUnknown(value, ['light', 'dark'], source);
  return {
    light: parseColor('background.light', value['light'], source),
    dark: parseColor('background.dark', value['dark'], source),
  };
}

function parseFont(value: unknown, source: string): Font | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!isJsonObject(value)) {
    throw new Error(`${source}: "font" is no object, expected { "family": … }`);
  }
  refuseUnknown(value, ['family', 'headingWeight'], source);
  const { family, headingWeight } = value;
  if (typeof family !== 'string' || !FONT_FAMILY.test(family)) {
    throw new Error(`${source}: "font.family" is not the name of a font`);
  }
  if (headingWeight !== undefined && !isWeight(headingWeight)) {
    throw new Error(`${source}: "font.headingWeight" is not a weight, expected a number like 600`);
  }
  return { family, headingWeight };
}

function isWeight(value: unknown): value is number {
  return typeof value === 'number' && value >= 1 && value <= HEAVIEST;
}

function parseThemeConfig(content: string, source: string): ThemeConfig {
  const values = parseJsonObject(content, source);
  refuseUnknown(values, FIELDS, source);
  const primary = parseColor('primary', values['primary'], source);
  const backgrounds = parseBackgrounds(values['background'], source);
  const optional = Object.fromEntries(
    OPTIONAL_COLORS.filter((field) => values[field] !== undefined).map((field) => [
      field,
      parseColor(field, values[field], source),
    ]),
  );
  return {
    light: { ...optional, primary, background: backgrounds.light },
    dark: { ...optional, primary, background: backgrounds.dark },
    font: parseFont(values['font'], source),
  };
}

/** What Material generates for these colours; the folder of the kit is only the root the dry run looks at. */
async function runThemeSchematic(colors: Colors): Promise<string> {
  const folder = import.meta.dirname;
  const workflow = new NodeWorkflow(folder, {
    dryRun: true,
    schemaValidation: true,
    resolvePaths: [folder],
  });
  let theme: string | undefined;
  workflow.reporter.subscribe((event) => {
    if (event.kind === 'create') {
      theme = new TextDecoder().decode(event.content);
    }
  });
  const run = workflow.execute({
    collection: '@angular/material',
    schematic: 'theme-color',
    options: {
      primaryColor: colors.primary,
      secondaryColor: colors.secondary,
      tertiaryColor: colors.tertiary,
      neutralColor: colors.background,
      includeHighContrast: true,
      isScss: false,
    },
  });
  await run.forEach(() => undefined);
  if (theme === undefined) {
    throw new Error('Angular Material generated no theme');
  }
  return theme;
}

/** The light values of one theme with the dark ones of the other; both have the same lines. */
function combine(light: string, dark: string): string {
  const darkValues = [...dark.matchAll(COLOR_PAIR)].map(([, , value]) => value ?? '');
  return light.replace(
    COLOR_PAIR,
    (_pair, value: string) => `light-dark(${value}, ${darkValues.shift() ?? ''})`,
  );
}

function withFont(theme: string, { family, headingWeight }: Font): string {
  const named = theme.replace(FONT_TOKEN, `$1"${family}", ${FALLBACK_FONTS};`);
  return headingWeight === undefined
    ? named
    : named.replace(HEADING_WEIGHT_TOKEN, `$1${String(headingWeight)};`);
}

async function generateTheme({ light, dark, font }: ThemeConfig): Promise<string> {
  const lightTheme = await runThemeSchematic(light);
  const colors =
    light.background === dark.background
      ? lightTheme
      : combine(lightTheme, await runThemeSchematic(dark));
  const theme = font === undefined ? colors : withFont(colors, font);
  return [
    '/* Generated by `angular-service-kit theme` from the theme configuration of the app. Do not edit. */',
    theme.trimEnd(),
    '',
    '/* Until a choice is applied, the page follows the device. */',
    'html {',
    '  color-scheme: light dark;',
    '}',
    '',
  ].join('\n');
}

async function themeFor(files: ThemeFiles): Promise<string> {
  if (!existsSync(files.config)) {
    throw new Error(`${files.config}: the theme configuration is missing`);
  }
  return generateTheme(parseThemeConfig(readFileSync(files.config, 'utf8'), files.config));
}

/** Writes the theme file; a wrong configuration throws before the present file is touched. */
export async function writeTheme(files: ThemeFiles): Promise<void> {
  const theme = await themeFor(files);
  writeFileSync(files.theme, theme);
}

/** Whether the theme file is exactly what its configuration generates. */
export async function isThemeCurrent(files: ThemeFiles): Promise<boolean> {
  const theme = await themeFor(files);
  return existsSync(files.theme) && readFileSync(files.theme, 'utf8') === theme;
}
