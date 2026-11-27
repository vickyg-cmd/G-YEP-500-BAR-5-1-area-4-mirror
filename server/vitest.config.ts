import { defineConfig } from 'vitest/config';

// Each test sets the environment variables it needs, so no .env file is required.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.spec.ts'],
  },
});
