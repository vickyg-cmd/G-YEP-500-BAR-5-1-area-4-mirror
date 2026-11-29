import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  // Each test starts logged out.
  sessionStorage.clear();
});
