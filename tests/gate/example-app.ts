// gate-examples/ is a small app that is checked with the settings of the kit. The files marked `.counterexample.` break
// one rule each, on purpose; all others are allowed.
import { globSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { performCompilation, readConfiguration } from '@angular/compiler-cli';
import { cruise, type ICruiseResult } from 'dependency-cruiser';
import { ESLint } from 'eslint';
import stylelint from 'stylelint';
import boundaries from '../../projects/angular-service-kit/tools/dependency-cruiser.ts';

const APP = resolve(import.meta.dirname, '../../gate-examples');

/** What a check says about a file: where and which rule. */
export interface Finding {
  readonly file: string;
  readonly rule: string;
}

export function examplesIn(folder: string): string[] {
  return globSync(`${folder}/*.*`, { cwd: APP });
}

async function lintCode(files: readonly string[]): Promise<Finding[]> {
  const eslint = new ESLint({ cwd: APP });
  const results = await eslint.lintFiles([...files]);
  return results.flatMap(({ filePath, messages }) =>
    messages.map(({ ruleId }) => ({ file: relative(APP, filePath), rule: ruleId ?? 'parser' })),
  );
}

async function lintStyles(files: readonly string[]): Promise<Finding[]> {
  const { results } = await stylelint.lint({ cwd: APP, files: [...files] });
  return results.flatMap(({ source, warnings }) =>
    warnings.map(({ rule }) => ({ file: relative(APP, source ?? ''), rule })),
  );
}

function compile(files: readonly string[]): Finding[] {
  const { options } = readConfiguration(resolve(APP, 'tsconfig.json'));
  const { diagnostics } = performCompilation({
    rootNames: files.map((file) => resolve(APP, file)),
    options: { ...options, noEmit: true },
  });
  return diagnostics.map(({ file, code }) => ({
    file: relative(APP, file?.fileName ?? ''),
    rule: `TS${String(code)}`,
  }));
}

/** Everything the gate says about these files: compiler, ESLint and stylelint. */
export async function checkFiles(files: readonly string[]): Promise<Finding[]> {
  const withEnding = (ending: string) => files.filter((file) => file.endsWith(ending));
  const code = [...withEnding('.ts'), ...withEnding('.html')];
  const styles = [...withEnding('.css'), ...withEnding('.scss')];
  return [
    ...(code.length === 0 ? [] : await lintCode(code)),
    ...(styles.length === 0 ? [] : await lintStyles(styles)),
    ...compile(withEnding('.ts')),
  ];
}

/** An import between two files of the app. */
interface ExampleImport {
  readonly file: string;
  readonly imports: string;
}

/** Every import of the app that crosses a boundary; without this one among the imports checked, it is an error. */
export async function checkBoundaries({ file, imports }: ExampleImport): Promise<Finding[]> {
  const { output } = await cruise(['src'], {
    ...boundaries.options,
    baseDir: APP,
    ruleSet: boundaries,
    validate: true,
  });
  if (typeof output === 'string') {
    throw new Error(`dependency-cruiser gave no result: ${output}`);
  }
  const checked = output.modules.find(({ source }) => source === file)?.dependencies ?? [];
  if (!checked.some(({ resolved }) => resolved === imports)) {
    throw new Error(`the import of ${imports} in ${file} was not checked`);
  }
  return violationsOf(output);
}

function violationsOf({ summary }: ICruiseResult): Finding[] {
  return summary.violations.map(({ from, rule }) => ({ file: from, rule: rule.name }));
}
