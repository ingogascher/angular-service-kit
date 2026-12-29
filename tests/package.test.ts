import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { findOnlyDeferred } from '../scripts/package.ts';

const DEFERRED = 'deferBlockDependencies: [() => [import("later").then((m) => m.Later)]]';
const PRESENT = 'dependencies: [{\n\t\t\tkind: "component",\n\t\t\ttype: Other }]';

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'package-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

test.each([
  { name: 'only a deferred component', parts: [DEFERRED], found: ['Example'] },
  { name: 'another one next to it', parts: [PRESENT, DEFERRED], found: [] },
  { name: 'nothing deferred', parts: [], found: [] },
])('073: a component with $name', ({ parts, found }) => {
  // given
  mkdirSync(join(folder, 'fesm2022'));
  const declaration = ['type: Example', ...parts].join(',\n\t\t');
  writeFileSync(
    join(folder, 'fesm2022', 'example.mjs'),
    `static ɵcmp = i0.ɵɵngDeclareComponent({ ${declaration} });`,
  );

  // when
  const components = findOnlyDeferred(folder);

  // then
  expect(components).toEqual(found);
});

test('073: a package that is not built', () => {
  // when
  const check = () => findOnlyDeferred(folder);

  // then
  expect(check).toThrow('no built package');
});
