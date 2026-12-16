import { readRequiredEnvironmentVariable } from '../environment/read-required-environment-variable.js';

/** Where the provider sends the user back. It must be registered in each app. */
export function callbackAddress(serviceId: string): string {
  const server =
    process.env.OAUTH_CALLBACK_BASE_ADDRESS ||
    `http://localhost:${readRequiredEnvironmentVariable('PORT')}`;
  return `${server.replace(/\/+$/, '')}/oauth/${serviceId}/callback`;
}

/**
 * The only places a user can be sent to once the provider answered. Compared
 * as whole strings: no prefix, no pattern, so nothing "close" gets through.
 */
export function allowedRedirects(): string[] {
  const list = process.env.OAUTH_ALLOWED_REDIRECTS;
  if (list) {
    return list
      .split(',')
      .map((address) => address.trim())
      .filter(Boolean);
  }
  return [`${readRequiredEnvironmentVariable('WEB_CLIENT_ADDRESS')}/services`];
}
