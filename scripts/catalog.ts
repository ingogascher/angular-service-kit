// The catalogue is complete when every component has a story file next to it that shows it.
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const COMPONENT_CLASS = /@Component\([\s\S]*?\bclass\s+(\w+)/g;
const NO_COMPONENT_FILE = /\.(?:spec|stories|d)\.ts$/;

function componentsIn(path: string): string[] {
  return [...readFileSync(path, 'utf8').matchAll(COMPONENT_CLASS)].flatMap(
    ([, name]) => name ?? [],
  );
}

/** An entry is a story file that names the component as its subject and exports at least one story. */
function hasEntry(path: string, component: string): boolean {
  const stories = path.replace(/\.ts$/, '.stories.ts');
  if (!existsSync(stories)) {
    return false;
  }
  const content = readFileSync(stories, 'utf8');
  return (
    new RegExp(`\\bcomponent: ${component}\\b`).test(content) && /^export const /m.test(content)
  );
}

/** No components of the kit: packages, and the example app of the tests. */
const FOREIGN_FOLDERS = ['**/node_modules/**', 'example/**'];

/** The names of the components below a folder that the catalogue does not show. */
export function findComponentsWithoutEntry(folder: string): string[] {
  return globSync('**/*.ts', { cwd: folder, exclude: FOREIGN_FOLDERS })
    .filter((file) => !NO_COMPONENT_FILE.test(file))
    .map((file) => join(folder, file))
    .flatMap((path) => componentsIn(path).filter((component) => !hasEntry(path, component)));
}
