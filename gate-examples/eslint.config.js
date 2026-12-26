// Exactly what an app writes, with the source of the kit in place of the package.
import { createEslintConfig } from '../projects/angular-service-kit/tools/eslint.ts';

export default createEslintConfig({ tsconfigRootDir: import.meta.dirname, prefix: 'example' });
