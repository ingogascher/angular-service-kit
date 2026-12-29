/**
 * Checks the built package: a component with `@defer` needs a component or directive outside of it as well.
 * Without one, Angular takes the template for plain HTML when an app translates the package at run time, as `ng test`
 * does. The deferred part then stays an empty, unknown element, although a built app shows it.
 */
import { globSync, readFileSync } from 'node:fs';

const DECLARATION = 'ɵɵngDeclareComponent({';

const files = globSync('dist/angular-service-kit/fesm2022/*.mjs');
const incomplete = files
  .flatMap((file) => readFileSync(file, 'utf8').split(DECLARATION).slice(1))
  .filter(
    (declaration) =>
      declaration.includes('\n\t\tdeferBlockDependencies: ') &&
      !/\n\t\tdependencies: \[\{\n\t+kind: "(component|directive)"/u.test(declaration),
  )
  .map((declaration) => /\n\t\ttype: (\w+)/u.exec(declaration)?.[1] ?? 'unknown');

for (const component of incomplete) {
  console.error(`package: ${component} has no component or directive outside of @defer`);
}
if (files.length === 0) {
  console.error('package: dist/angular-service-kit is not built');
}
process.exitCode = files.length === 0 || incomplete.length > 0 ? 1 : 0;
