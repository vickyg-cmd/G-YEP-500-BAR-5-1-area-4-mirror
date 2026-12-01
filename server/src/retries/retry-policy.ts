import { readOptionalWholeNumber } from '../environment/read-optional-whole-number.js';

export interface RetryPolicy {
  maxAttempts: number;
  firstDelayInSeconds: number;
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 3,
  firstDelayInSeconds: 5,
};

export const MAXIMUM_ATTEMPTS = 10;
export const MAXIMUM_WAIT_IN_SECONDS = 60 * 60;

export function readRetryPolicyFromEnvironment(): RetryPolicy {
  return {
    maxAttempts: readOptionalWholeNumber(
      'RETRY_MAX_ATTEMPTS',
      DEFAULT_RETRY_POLICY.maxAttempts,
      MAXIMUM_ATTEMPTS,
    ),
    firstDelayInSeconds: readOptionalWholeNumber(
      'RETRY_FIRST_DELAY_IN_SECONDS',
      DEFAULT_RETRY_POLICY.firstDelayInSeconds,
      MAXIMUM_WAIT_IN_SECONDS,
    ),
  };
}

export function secondsBeforeRetry(
  policy: RetryPolicy,
  failedAttempts: number,
): number {
  const doubledDelay = policy.firstDelayInSeconds * 2 ** (failedAttempts - 1);
  return Math.min(doubledDelay, MAXIMUM_WAIT_IN_SECONDS);
}
