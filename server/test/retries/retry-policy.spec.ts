import {
  DEFAULT_RETRY_POLICY,
  MAXIMUM_WAIT_IN_SECONDS,
  readRetryPolicyFromEnvironment,
  secondsBeforeRetry,
} from '../../src/retries/retry-policy.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the retry policy', () => {
  it('doubles the wait after each failed attempt', () => {
    const policy = { maxAttempts: 4, firstDelayInSeconds: 2 };

    const waits = [1, 2, 3].map((failed) => secondsBeforeRetry(policy, failed));

    expect(waits).toEqual([2, 4, 8]);
  });

  it('never waits more than one hour, however many attempts failed', () => {
    const policy = { maxAttempts: 10, firstDelayInSeconds: 3600 };

    expect(secondsBeforeRetry(policy, 9)).toBe(MAXIMUM_WAIT_IN_SECONDS);
  });

  it('uses 3 attempts and a first wait of 1 second when nothing is set', () => {
    vi.stubEnv('RETRY_MAX_ATTEMPTS', '');
    vi.stubEnv('RETRY_FIRST_DELAY_IN_SECONDS', '');

    expect(readRetryPolicyFromEnvironment()).toEqual(DEFAULT_RETRY_POLICY);
  });

  it('reads the number of attempts and the first wait from the environment', () => {
    vi.stubEnv('RETRY_MAX_ATTEMPTS', '5');
    vi.stubEnv('RETRY_FIRST_DELAY_IN_SECONDS', '2');

    expect(readRetryPolicyFromEnvironment()).toEqual({
      maxAttempts: 5,
      firstDelayInSeconds: 2,
    });
  });

  it.each(['0', '-1', 'three', '1.5', '11'])(
    'refuses %s as a number of attempts',
    (value) => {
      vi.stubEnv('RETRY_MAX_ATTEMPTS', value);

      expect(() => readRetryPolicyFromEnvironment()).toThrow(
        'RETRY_MAX_ATTEMPTS environment variable must be a whole number from 1 to 10',
      );
    },
  );

  it('refuses a first wait longer than one hour', () => {
    vi.stubEnv('RETRY_FIRST_DELAY_IN_SECONDS', '3601');

    expect(() => readRetryPolicyFromEnvironment()).toThrow(
      'RETRY_FIRST_DELAY_IN_SECONDS environment variable must be a whole number from 1 to 3600',
    );
  });
});
