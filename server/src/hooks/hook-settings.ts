import { readOptionalWholeNumber } from '../environment/read-optional-whole-number.js';

export interface HookSettings {
  checkIntervalInSeconds: number;
  actionTimeoutInSeconds: number;
}

export const DEFAULT_HOOK_SETTINGS: HookSettings = {
  checkIntervalInSeconds: 30,
  actionTimeoutInSeconds: 10,
};

export const MAXIMUM_HOOK_SECONDS = 24 * 60 * 60;

export const HOOK_SETTINGS = Symbol('HookSettings');

export function readHookSettingsFromEnvironment(): HookSettings {
  return {
    checkIntervalInSeconds: readOptionalWholeNumber(
      'HOOK_CHECK_INTERVAL_IN_SECONDS',
      DEFAULT_HOOK_SETTINGS.checkIntervalInSeconds,
      MAXIMUM_HOOK_SECONDS,
    ),
    actionTimeoutInSeconds: readOptionalWholeNumber(
      'HOOK_ACTION_TIMEOUT_IN_SECONDS',
      DEFAULT_HOOK_SETTINGS.actionTimeoutInSeconds,
      MAXIMUM_HOOK_SECONDS,
    ),
  };
}
