export interface RetryPolicy {
  maxAttempts: number;
  firstDelayInMilliseconds: number;
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 3,
  firstDelayInMilliseconds: 1000,
};

export function readRetryPolicyFromEnvironment(): RetryPolicy {
  return {
    maxAttempts: readPositiveWholeNumber(
      'RETRY_MAX_ATTEMPTS',
      DEFAULT_RETRY_POLICY.maxAttempts,
    ),
    firstDelayInMilliseconds: readPositiveWholeNumber(
      'RETRY_FIRST_DELAY_IN_MILLISECONDS',
      DEFAULT_RETRY_POLICY.firstDelayInMilliseconds,
    ),
  };
}

export function delayBeforeRetry(
  policy: RetryPolicy,
  failedAttempts: number,
): number {
  return policy.firstDelayInMilliseconds * 2 ** (failedAttempts - 1);
}

function readPositiveWholeNumber(name: string, defaultValue: number): number {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return defaultValue;
  }
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error(
      `${name} environment variable must be a whole number from 1`,
    );
  }
  return Number(value);
}
