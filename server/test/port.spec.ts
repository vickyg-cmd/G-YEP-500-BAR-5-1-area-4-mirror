import { readPortFromEnvironment } from '../src/environment/read-port-from-environment.js';

describe('readPortFromEnvironment', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads the port from the PORT variable', () => {
    vi.stubEnv('PORT', '9090');

    expect(readPortFromEnvironment()).toBe(9090);
  });

  it('fails clearly when PORT is not set', () => {
    vi.stubEnv('PORT', '');

    expect(() => readPortFromEnvironment()).toThrow(
      'PORT environment variable is not set',
    );
  });

  it.each(['abc', '80.5', '-1', '0', '65536'])(
    'refuses "%s" as a port',
    (value) => {
      vi.stubEnv('PORT', value);

      expect(() => readPortFromEnvironment()).toThrow(
        'PORT environment variable must be a number from 1 to 65535',
      );
    },
  );
});
