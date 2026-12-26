import { defineConfig } from 'vitest/config';

// Tests of the commands and settings of the kit and of the built catalogue, in Node. The components have their tests next
// to them; they run in a browser through `ng test`.
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['projects/angular-service-kit/tools/**/*.ts', 'scripts/**/*.ts'],
      reporter: ['text'],
      thresholds: {
        'projects/angular-service-kit/tools/**': { lines: 90 },
        'scripts/**': { lines: 75 },
      },
    },
    projects: [
      { test: { name: 'tools', include: ['tests/*.test.ts'], testTimeout: 120_000 } },
      { test: { name: 'catalog', include: ['tests/catalog/*.test.ts'], testTimeout: 120_000 } },
    ],
  },
});
