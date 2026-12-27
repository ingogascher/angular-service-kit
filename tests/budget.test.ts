import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { runCommand } from '../projects/angular-service-kit/tools/command.ts';

const KILOBYTE = 1000;

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'budget-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

/**
 * A built app whose page loads these scripts: the first one by itself and named once more in advance, the others only in
 * advance. Random text cannot be compressed below its size.
 */
function buildApp(scripts: Readonly<Record<string, number>>): void {
  const tags = Object.entries(scripts).map(([name, kilobytes], index) => {
    writeFileSync(join(folder, name), randomBytes(kilobytes * KILOBYTE));
    const inAdvance = `<link rel="modulepreload" href="${name}">`;
    return index === 0 ? `${inAdvance}<script src="${name}" type="module"></script>` : inAdvance;
  });
  writeFileSync(join(folder, 'lazy.js'), randomBytes(100 * KILOBYTE));
  writeFileSync(join(folder, 'index.html'), `<!doctype html><html>${tags.join('')}</html>`);
}

/** Runs the command of the kit as an app does. */
async function runBudget(...options: string[]) {
  const lines: string[] = [];
  const write = (line: string) => lines.push(line);
  const exitCode = await runCommand(['budget', '--app', folder, ...options], {
    log: write,
    error: write,
  });
  return { exitCode, output: lines.join('\n') };
}

test.each([
  {
    name: 'below the limit',
    scripts: { 'main.js': 10, 'chunk.js': 10 },
    exitCode: 0,
    says: '30.0 KB',
  },
  { name: 'over the limit', scripts: { 'main.js': 20, 'chunk.js': 20 }, exitCode: 1, says: 'over' },
  { name: 'a page without scripts', scripts: {}, exitCode: 1, says: 'no script' },
])('001 TC-028: budget of the initial JavaScript: $name', async ({ scripts, exitCode, says }) => {
  // given
  buildApp(scripts);

  // when
  const result = await runBudget('--limit', '30');

  // then
  expect(result.output).toContain(says);
  expect(result.exitCode).toBe(exitCode);
});

test.each([
  { name: 'missing', options: [] },
  { name: 'not a number', options: ['--limit', 'much'] },
])('001 TC-028: budget of the initial JavaScript: the limit is $name', async ({ options }) => {
  // given
  buildApp({ 'main.js': 10 });

  // when
  const result = await runBudget(...options);

  // then
  expect(result.output).toContain('--limit');
  expect(result.exitCode).toBe(1);
});
