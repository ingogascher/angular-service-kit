import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { runCommand } from '../projects/angular-service-kit/tools/command.ts';
import type { AskNpm } from '../projects/angular-service-kit/tools/npm.ts';

const PACKAGE = 'example-package';
const LOCKED_VERSION = '1.2.0';
const ADVISORY = 'GHSA-aaaa-bbbb-cccc';
const LONG_AGO = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

let folder: string;

/** A project with one dependency from the registry and one from an address. */
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'dependencies-'));
  writeJson('package.json', {
    dependencies: { [PACKAGE]: LOCKED_VERSION, 'other-package': 'https://example.org/other.tgz' },
  });
  writeJson('package-lock.json', {
    packages: { [`node_modules/${PACKAGE}`]: { version: LOCKED_VERSION } },
  });
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

function writeJson(file: string, content: Readonly<Record<string, unknown>>): void {
  writeFileSync(join(folder, file), JSON.stringify(content));
}

/** npm audit with one vulnerability; a package that inherits it names only the package. */
const oneVulnerability: AskNpm = () =>
  Promise.resolve({
    vulnerabilities: {
      [PACKAGE]: {
        via: [
          {
            name: PACKAGE,
            range: '<1.3.0',
            severity: 'high',
            title: 'Example',
            url: `https://github.com/advisories/${ADVISORY}`,
          },
        ],
      },
      'parent-package': { via: [PACKAGE] },
    },
  });
const noVulnerability: AskNpm = () => Promise.resolve({ vulnerabilities: {} });
const noReport: AskNpm = () => Promise.resolve({ error: { code: 'ENOLOCK' } });
/** Without a network npm still prints an object: its error. */
const noAnswer: AskNpm = () => Promise.resolve({ error: { code: 'ENOTFOUND' } });

/** The registry with these versions of the package, each published so many days ago; the last one is `latest`. */
function published(
  daysAgo: Readonly<Record<string, number>>,
  { withdrawn }: Readonly<{ withdrawn?: string }> = {},
): AskNpm {
  const versions = Object.entries({ [LOCKED_VERSION]: LONG_AGO, ...daysAgo });
  return (args) => {
    if (!args.includes(PACKAGE)) {
      return Promise.resolve({ error: { code: 'E404' } });
    }
    return Promise.resolve({
      versions: versions.map(([version]) => version).filter((version) => version !== withdrawn),
      'dist-tags': { latest: versions.at(-1)?.[0] },
      time: Object.fromEntries(
        versions.map(([version, days]) => [
          version,
          new Date(Date.now() - days * DAY_MS).toISOString(),
        ]),
      ),
    });
  };
}

interface Dependency {
  readonly name: string;
  readonly specification: string;
  readonly locked: string;
}

/** The project depends on this instead. */
function dependOn({ name, specification, locked }: Dependency): void {
  writeJson('package.json', { dependencies: { [name]: specification } });
  writeJson('package-lock.json', { packages: { [`node_modules/${name}`]: { version: locked } } });
}

async function check(command: 'audit' | 'outdated', askNpm: AskNpm) {
  const lines: string[] = [];
  const add = (line: string) => {
    lines.push(line);
  };
  const exitCode = await runCommand([command], { log: add, error: add }, { folder, askNpm });
  return { exitCode, lines: lines.join('\n') };
}

test.each([
  { name: 'vulnerability', askNpm: oneVulnerability, exceptions: {}, names: ADVISORY },
  {
    name: 'exception without a reason',
    askNpm: oneVulnerability,
    exceptions: { [ADVISORY]: ' ' },
    names: ADVISORY,
  },
  {
    name: 'exception nothing needs any more',
    askNpm: noVulnerability,
    exceptions: { [ADVISORY]: 'no fix yet' },
    names: ADVISORY,
  },
  { name: 'npm gives no report', askNpm: noReport, exceptions: {}, names: 'no report' },
])('001 TC-032: audit is red: $name', async ({ askNpm, exceptions, names }) => {
  // given
  writeJson('audit-exceptions.json', exceptions);

  // when
  const { exitCode, lines } = await check('audit', askNpm);

  // then
  expect(exitCode).not.toBe(0);
  expect(lines).toContain(names);
});

test('001 TC-032: audit is green: vulnerability with a reasoned exception', async () => {
  // given
  writeJson('audit-exceptions.json', { [ADVISORY]: 'no fix yet' });

  // when
  const { exitCode } = await check('audit', oneVulnerability);

  // then
  expect(exitCode).toBe(0);
});

test.each([
  { name: 'newer version for 8 days', askNpm: published({ '1.3.0': 8 }), names: '1.3.0' },
  {
    name: 'newer version of the same major in spite of an exception',
    askNpm: published({ '1.3.0': LONG_AGO, '2.0.0': LONG_AGO }),
    exceptions: { [PACKAGE]: 'waits for another package' },
    names: '1.3.0',
  },
  { name: 'the registry does not answer', askNpm: noAnswer, names: PACKAGE },
])('001 TC-032: outdated is red: $name', async ({ askNpm, exceptions = {}, names }) => {
  // given
  writeJson('outdated-exceptions.json', exceptions);

  // when
  const { exitCode, lines } = await check('outdated', askNpm);

  // then
  expect(exitCode).not.toBe(0);
  expect(lines).toContain(names);
});

test.each([
  {
    name: 'package under another name',
    dependency: {
      name: 'alias',
      specification: `npm:${PACKAGE}@${LOCKED_VERSION}`,
      locked: LOCKED_VERSION,
    },
    newer: '1.3.0',
  },
  {
    name: 'release after the locked preview',
    dependency: { name: PACKAGE, specification: '2.0.0-rc.1', locked: '2.0.0-rc.1' },
    newer: '2.0.0',
  },
])('001 TC-032: outdated is red: $name', async ({ dependency, newer }) => {
  // given
  dependOn(dependency);

  // when
  const { exitCode, lines } = await check('outdated', published({ [newer]: LONG_AGO }));

  // then
  expect(exitCode).not.toBe(0);
  expect(lines).toContain(`-> ${newer}`);
});

test.each([
  {
    name: 'newer version that was withdrawn',
    askNpm: published({ '1.2.1': LONG_AGO, '1.3.0': 1 }, { withdrawn: '1.2.1' }),
  },
  { name: 'newer version for 6 days', askNpm: published({ '1.3.0': 6 }) },
  {
    name: 'later major with an exception',
    askNpm: published({ '2.0.0': LONG_AGO }),
    exceptions: { [PACKAGE]: 'waits for another package' },
  },
])('001 TC-032: outdated is green: $name', async ({ askNpm, exceptions = {} }) => {
  // given
  writeJson('outdated-exceptions.json', exceptions);

  // when
  const { exitCode } = await check('outdated', askNpm);

  // then
  expect(exitCode).toBe(0);
});
