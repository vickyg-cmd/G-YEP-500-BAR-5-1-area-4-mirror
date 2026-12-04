// The services a user can connect. Adding one is adding an entry here and its
// <ID>_CLIENT_ID and <ID>_CLIENT_SECRET variables. A server only offers the
// services that have both.

export interface OAuthProvider {
  id: string;
  name: string;
  authorizeUrl: string;
  tokenUrl: string;
  /** As this provider writes them in the "scope" parameter. */
  scope?: string;
  extraAuthorizeParameters?: Record<string, string>;
  /** Where the client id and secret go when asking for a token. */
  clientAuthentication: 'body' | 'basic';
  tokenBody: 'form' | 'json';
  tokenHeaders?: Record<string, string>;
}

export const OAUTH_PROVIDERS: readonly OAuthProvider[] = [
  {
    id: 'github',
    name: 'GitHub',
    authorizeUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'repo',
    clientAuthentication: 'body',
    tokenBody: 'form',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    authorizeUrl: 'https://www.dropbox.com/oauth2/authorize',
    tokenUrl: 'https://api.dropboxapi.com/oauth2/token',
    scope: 'files.metadata.read files.content.read files.content.write',
    // Without it Dropbox gives no refresh token.
    extraAuthorizeParameters: { token_access_type: 'offline' },
    clientAuthentication: 'body',
    tokenBody: 'form',
  },
  {
    id: 'notion',
    name: 'Notion',
    authorizeUrl: 'https://api.notion.com/v1/oauth/authorize',
    tokenUrl: 'https://api.notion.com/v1/oauth/token',
    // No scope: Notion's capabilities are chosen when the app is registered.
    extraAuthorizeParameters: { owner: 'user' },
    clientAuthentication: 'basic',
    tokenBody: 'json',
    tokenHeaders: { 'Notion-Version': '2022-06-28' },
  },
  {
    id: 'todoist',
    name: 'Todoist',
    authorizeUrl: 'https://app.todoist.com/oauth/authorize',
    tokenUrl: 'https://api.todoist.com/oauth/access_token',
    scope: 'data:read_write',
    clientAuthentication: 'body',
    tokenBody: 'form',
  },
];

export interface ConfiguredProvider extends OAuthProvider {
  clientId: string;
  clientSecret: string;
}

export function findConfiguredProvider(
  id: string,
): ConfiguredProvider | undefined {
  const provider = OAUTH_PROVIDERS.find((candidate) => candidate.id === id);
  if (!provider) {
    return undefined;
  }
  const prefix = provider.id.toUpperCase();
  const clientId = process.env[`${prefix}_CLIENT_ID`];
  const clientSecret = process.env[`${prefix}_CLIENT_SECRET`];
  return clientId && clientSecret
    ? { ...provider, clientId, clientSecret }
    : undefined;
}
