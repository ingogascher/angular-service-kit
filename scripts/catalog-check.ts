// make policy: red when a component of the kit has no entry in the catalogue.
import { findComponentsWithoutEntry } from './catalog.ts';

const missing = findComponentsWithoutEntry('projects/angular-service-kit');
for (const component of missing) {
  console.error(`catalog: ${component} has no entry, add a story next to it`);
}
process.exitCode = missing.length === 0 ? 0 : 1;
