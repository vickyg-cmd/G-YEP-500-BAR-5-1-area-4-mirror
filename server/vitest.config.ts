import { defineConfig } from 'vitest/config';

// Each test sets the environment variables it needs, so no .env file is required.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.spec.ts'],
    // No test reaches the real database.
    setupFiles: ['test/setup.ts'],
    // main.ts only starts the server; the tests build the same application
    // through createApplication().
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/main.ts'],
      reporter: ['text'],
    },
  },
});
