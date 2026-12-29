// make build: red when a component of the package would stay empty in the tests of an app.
import { findOnlyDeferred } from './package.ts';

const onlyDeferred = findOnlyDeferred('dist/angular-service-kit');
for (const component of onlyDeferred) {
  console.error(`package: ${component} has no component or directive outside of @defer`);
}
process.exitCode = onlyDeferred.length === 0 ? 0 : 1;
