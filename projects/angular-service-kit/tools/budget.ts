// The JavaScript a built app loads at its start, compressed as a web server sends it. The budgets of Angular itself
// count uncompressed sizes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/** Every script the page names: loaded by itself or in advance for a script that imports it. */
const SCRIPT = /(?:src|href)="([^"]+\.js)"/g;

/** A script the page of the app loads at its start. */
export interface InitialScript {
  readonly name: string;
  readonly bytes: number;
}

/** Every script the page in this folder names. */
export function initialScripts(folder: string): InitialScript[] {
  const page = readFileSync(join(folder, 'index.html'), 'utf8');
  return Array.from(page.matchAll(SCRIPT), ([, name = '']) => ({
    name,
    bytes: gzipSync(readFileSync(join(folder, name)), { level: 9 }).length,
  }));
}
