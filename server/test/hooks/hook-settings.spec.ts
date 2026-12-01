import {
  DEFAULT_HOOK_SETTINGS,
  readHookSettingsFromEnvironment,
} from '../../src/hooks/hook-settings.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the hook settings', () => {
  it('checks every 30 seconds and waits 10 seconds for an Action when nothing is set', () => {
    vi.stubEnv('HOOK_CHECK_INTERVAL_IN_SECONDS', '');
    vi.stubEnv('HOOK_ACTION_TIMEOUT_IN_SECONDS', '');

    expect(readHookSettingsFromEnvironment()).toEqual(DEFAULT_HOOK_SETTINGS);
  });

  it('reads the check interval and the Action timeout from the environment', () => {
    vi.stubEnv('HOOK_CHECK_INTERVAL_IN_SECONDS', '60');
    vi.stubEnv('HOOK_ACTION_TIMEOUT_IN_SECONDS', '5');

    expect(readHookSettingsFromEnvironment()).toEqual({
      checkIntervalInSeconds: 60,
      actionTimeoutInSeconds: 5,
    });
  });

  it('accepts one day, the longest value', () => {
    vi.stubEnv('HOOK_CHECK_INTERVAL_IN_SECONDS', '86400');

    expect(readHookSettingsFromEnvironment().checkIntervalInSeconds).toBe(
      86400,
    );
  });

  it.each(['0', '-5', 'often', '2.5', '86401', '3000000'])(
    'refuses %s as a check interval',
    (value) => {
      vi.stubEnv('HOOK_CHECK_INTERVAL_IN_SECONDS', value);

      expect(() => readHookSettingsFromEnvironment()).toThrow(
        'HOOK_CHECK_INTERVAL_IN_SECONDS environment variable must be a whole number from 1 to 86400',
      );
    },
  );

  it('refuses an Action timeout longer than one day', () => {
    vi.stubEnv('HOOK_ACTION_TIMEOUT_IN_SECONDS', '86401');

    expect(() => readHookSettingsFromEnvironment()).toThrow(
      'HOOK_ACTION_TIMEOUT_IN_SECONDS environment variable must be a whole number from 1 to 86400',
    );
  });
});
