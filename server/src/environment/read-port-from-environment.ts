import { readRequiredEnvironmentVariable } from './read-required-environment-variable.js';

// There is no default port. A value that is not a port number is refused too,
// because Node would otherwise read a word as the path of a local socket.
export function readPortFromEnvironment(): number {
  const value = readRequiredEnvironmentVariable('PORT');
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error('PORT environment variable must be a number from 1 to 65535');
  }
  return port;
}
