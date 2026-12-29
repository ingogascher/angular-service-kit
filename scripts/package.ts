import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DECLARATION = 'ɵɵngDeclareComponent({';
const DEFERRED = /\bdeferBlockDependencies: /u;
const PRESENT = /\bdependencies: \[\{\s+kind: "(component|directive)"/u;
const NAME = /\btype: (\w+)/u;

/**
 * The components of a built package that use `@defer` and nothing but plain HTML outside of it. An app translates the
 * package at run time in `ng test`; Angular then takes the whole template for plain HTML, and the deferred part stays
 * an empty, unknown element.
 */
export function findOnlyDeferred(folder: string): string[] {
  const files = globSync(join(folder, 'fesm2022', '*.mjs'));
  if (files.length === 0) {
    throw new Error(`no built package in ${folder}`);
  }
  return files
    .flatMap((file) => readFileSync(file, 'utf8').split(DECLARATION).slice(1))
    .filter((declaration) => DEFERRED.test(declaration) && !PRESENT.test(declaration))
    .map((declaration) => NAME.exec(declaration)?.[1] ?? 'unknown');
}
