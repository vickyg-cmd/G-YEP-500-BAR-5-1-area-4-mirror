import { defineConfig } from 'vitest/config';

// Timing measurements, kept out of the normal test run and of mutation testing.
export default defineConfig({
  test: { include: ['bench/**/*.spec.ts'] },
});
