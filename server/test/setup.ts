import { useTestDatabaseOnly } from './test-database.js';

// Before every test file (vitest.config.ts).
useTestDatabaseOnly(process.env);
