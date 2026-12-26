import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { findComponentsWithoutEntry } from '../scripts/catalog.ts';

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'catalog-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

function addComponent(file: string, name: string): void {
  writeFileSync(
    join(folder, `${file}.ts`),
    `@Component({ selector: 'example-${file}', template: '' })\nexport class ${name} {}\n`,
  );
}

function addEntry(file: string, name: string): void {
  writeFileSync(
    join(folder, `${file}.stories.ts`),
    `export default { component: ${name} };\nexport const Default = {};\n`,
  );
}

test.each([
  { name: 'every component has an entry', entries: ['PriceTag', 'PriceList'], missing: [] },
  { name: 'one has none', entries: ['PriceTag'], missing: ['PriceList'] },
])('001 TC-023: check of the catalogue: $name', ({ entries, missing }) => {
  // given
  const components = { PriceTag: 'price-tag', PriceList: 'price-list' };
  for (const [name, file] of Object.entries(components)) {
    addComponent(file, name);
    if (entries.includes(name)) {
      addEntry(file, name);
    }
  }

  // when
  const withoutEntry = findComponentsWithoutEntry(folder);

  // then
  expect(withoutEntry).toEqual(missing);
});
