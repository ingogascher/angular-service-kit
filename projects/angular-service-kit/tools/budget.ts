// The JavaScript a built app loads at its start, compressed as a web server sends it. The budgets of Angular itself
// count uncompressed sizes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/**
 * Every script the page names: loaded by itself or in advance for a script that imports it. Angular names those by
 * `modulepreload` unless the build switches it off (`preloadInitial`); without it they would be missing here.
 */
const SCRIPT = /(?:src|href)="([^"]+\.js)"/g;

/** A script the page of the app loads at its start. */
export interface InitialScript {
  readonly name: string;
  readonly bytes: number;
}

/** Every script the page in this folder names, once each. */
export function initialScripts(folder: string): InitialScript[] {
  const page = readFileSync(join(folder, 'index.html'), 'utf8');
  const names = new Set(Array.from(page.matchAll(SCRIPT), ([, name = '']) => name));
  return Array.from(names, (name) => ({
    name,
    bytes: gzipSync(readFileSync(join(folder, name)), { level: 9 }).length,
  }));
}
