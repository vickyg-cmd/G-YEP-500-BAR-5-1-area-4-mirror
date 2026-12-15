import { Injectable } from '@nestjs/common';
import type { ConfiguredProvider } from './oauth-providers.js';

const TIMEOUT_IN_MILLISECONDS = 10_000;

export interface TokenSet {
  accessToken: string;
  refreshToken: string | undefined;
  expiresAt: Date | undefined;
}

/**
 * A provider did not give a token. The message never holds what was sent or
 * received, so it is safe to log.
 */
export class TokenRequestError extends Error {}

// The two calls to a provider's token address: a code for tokens, and a refresh
// token for new ones.
@Injectable()
export class OAuthClient {
  exchangeCode(
    provider: ConfiguredProvider,
    code: string,
    redirectUri: string,
  ): Promise<TokenSet> {
    return this.requestToken(provider, {
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    });
  }

  refresh(
    provider: ConfiguredProvider,
    refreshToken: string,
  ): Promise<TokenSet> {
    return this.requestToken(provider, {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });
  }

  /** Tells the provider that this token must stop working. */
  async revoke(provider: ConfiguredProvider, token: string): Promise<void> {
    const { method, url, authentication, body, headers } = provider.revocation;
    const credentials =
      authentication === 'bearer'
        ? `Bearer ${token}`
        : `Basic ${Buffer.from(`${provider.clientId}:${provider.clientSecret}`).toString('base64')}`;
    let response: Response;
    try {
      response = await fetch(url.replace('{client_id}', provider.clientId), {
        method,
        headers: {
          ...headers,
          Authorization: credentials,
          ...(body && {
            'Content-Type':
              body.format === 'json'
                ? 'application/json'
                : 'application/x-www-form-urlencoded',
          }),
        },
        body:
          body &&
          (body.format === 'json'
            ? JSON.stringify({ [body.field]: token })
            : new URLSearchParams({ [body.field]: token }).toString()),
        signal: AbortSignal.timeout(TIMEOUT_IN_MILLISECONDS),
        redirect: 'error',
      });
    } catch {
      throw new TokenRequestError(`${provider.name} did not answer correctly`);
    }
    if (!response.ok) {
      throw new TokenRequestError(
        `${provider.name} refused to revoke the token (${response.status})`,
      );
    }
  }

  private async requestToken(
    provider: ConfiguredProvider,
    grant: Record<string, string>,
  ): Promise<TokenSet> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...provider.tokenHeaders,
    };
    const fields = { ...grant };
    if (provider.clientAuthentication === 'basic') {
      const pair = `${provider.clientId}:${provider.clientSecret}`;
      headers.Authorization = `Basic ${Buffer.from(pair).toString('base64')}`;
    } else {
      fields.client_id = provider.clientId;
      fields.client_secret = provider.clientSecret;
    }
    headers['Content-Type'] =
      provider.tokenBody === 'json'
        ? 'application/json'
        : 'application/x-www-form-urlencoded';

    let status: number;
    let answer: Record<string, unknown>;
    try {
      const response = await fetch(provider.tokenUrl, {
        method: 'POST',
        headers,
        body:
          provider.tokenBody === 'json'
            ? JSON.stringify(fields)
            : new URLSearchParams(fields).toString(),
        signal: AbortSignal.timeout(TIMEOUT_IN_MILLISECONDS),
        // A redirect would send the secret somewhere else.
        redirect: 'error',
      });
      status = response.status;
      answer = ((await response.json()) ?? {}) as Record<string, unknown>;
    } catch {
      throw new TokenRequestError(`${provider.name} did not answer correctly`);
    }

    // GitHub refuses with a 200 and an "error" field, so the token decides.
    const accessToken = answer.access_token;
    if (status >= 300 || typeof accessToken !== 'string' || !accessToken) {
      throw new TokenRequestError(
        `${provider.name} refused the token request (${status}${errorCode(answer)})`,
      );
    }
    const lifetime = answer.expires_in;
    return {
      accessToken,
      refreshToken:
        typeof answer.refresh_token === 'string'
          ? answer.refresh_token
          : undefined,
      expiresAt:
        typeof lifetime === 'number'
          ? new Date(Date.now() + lifetime * 1000)
          : undefined,
    };
  }
}

// Only a short code such as "invalid_grant": never free text from the provider.
function errorCode(answer: Record<string, unknown>): string {
  const code = answer.error;
  return typeof code === 'string' && /^[a-z_]{1,40}$/.test(code)
    ? `, ${code}`
    : '';
}
