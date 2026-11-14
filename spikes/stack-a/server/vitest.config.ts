import { defineConfig } from 'vitest/config';

// The tests use the same database settings as the server.
process.loadEnvFile('../.env');

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.spec.ts'],
  },
});
