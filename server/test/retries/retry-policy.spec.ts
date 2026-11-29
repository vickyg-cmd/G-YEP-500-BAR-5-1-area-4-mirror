import {
  DEFAULT_RETRY_POLICY,
  delayBeforeRetry,
  readRetryPolicyFromEnvironment,
} from '../../src/retries/retry-policy.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the retry policy', () => {
  it('doubles the delay after each failed attempt', () => {
    const policy = { maxAttempts: 4, firstDelayInMilliseconds: 500 };

    expect([1, 2, 3].map((failed) => delayBeforeRetry(policy, failed))).toEqual(
      [500, 1000, 2000],
    );
  });

  it('uses 3 attempts and a first delay of 1 second when nothing is set', () => {
    vi.stubEnv('RETRY_MAX_ATTEMPTS', '');
    vi.stubEnv('RETRY_FIRST_DELAY_IN_MILLISECONDS', '');

    expect(readRetryPolicyFromEnvironment()).toEqual(DEFAULT_RETRY_POLICY);
  });

  it('reads the number of attempts and the first delay from the environment', () => {
    vi.stubEnv('RETRY_MAX_ATTEMPTS', '5');
    vi.stubEnv('RETRY_FIRST_DELAY_IN_MILLISECONDS', '200');

    expect(readRetryPolicyFromEnvironment()).toEqual({
      maxAttempts: 5,
      firstDelayInMilliseconds: 200,
    });
  });

  it.each(['0', '-1', 'three', '1.5'])(
    'refuses %s as a number of attempts',
    (value) => {
      vi.stubEnv('RETRY_MAX_ATTEMPTS', value);

      expect(() => readRetryPolicyFromEnvironment()).toThrow(
        'RETRY_MAX_ATTEMPTS environment variable must be a whole number from 1',
      );
    },
  );
});
