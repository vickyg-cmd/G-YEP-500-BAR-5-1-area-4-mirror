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

  it.each(['0', '-5', 'often', '2.5'])(
    'refuses %s as a check interval',
    (value) => {
      vi.stubEnv('HOOK_CHECK_INTERVAL_IN_SECONDS', value);

      expect(() => readHookSettingsFromEnvironment()).toThrow(
        'HOOK_CHECK_INTERVAL_IN_SECONDS environment variable must be a whole number from 1',
      );
    },
  );
});
