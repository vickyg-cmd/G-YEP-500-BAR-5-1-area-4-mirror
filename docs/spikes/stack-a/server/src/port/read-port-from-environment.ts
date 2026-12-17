import { readRequiredEnvironmentVariable } from '../environment/read-required-environment-variable.js';

export function readPortFromEnvironment(): string {
  return readRequiredEnvironmentVariable('PORT');
}
