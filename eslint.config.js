// The kit checks itself with its own settings, straight from the source. Left out are only the examples of the gate:
// gate-examples/ breaks the rules on purpose and is checked by tests/gate.test.ts.
import { createEslintConfig } from './projects/angular-service-kit/tools/eslint.ts';

export default [
  { ignores: ['gate-examples/'] },
  ...createEslintConfig({ tsconfigRootDir: import.meta.dirname, prefix: 'kit' }),
];
