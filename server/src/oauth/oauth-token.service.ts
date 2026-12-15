import { Inject, Injectable } from '@nestjs/common';
import { OAuthClient, type TokenSet } from './oauth-client.js';
import { findConfiguredProvider } from './oauth-providers.js';
import {
  SERVICE_TOKENS_REPOSITORY,
  type ServiceTokensRepository,
  type StoredServiceToken,
} from './service-tokens.repository.js';
import {
  TOKEN_CIPHER,
  UnreadableTokenError,
  type TokenCipher,
} from './token-cipher.js';

// A token about to expire is renewed before it is handed out.
const EXPIRY_MARGIN_IN_MILLISECONDS = 60_000;

/** The user has to connect the service, or connect it again. */
export class ServiceNotConnectedError extends Error {}

/** What a node calls to act in a user's name. */
@Injectable()
export class OAuthTokenService {
  // One refresh at a time for a user and a service: some providers give a new
  // refresh token each time, so a second call with the old one would be refused.
  private readonly refreshing = new Map<string, Promise<string>>();

  constructor(
    @Inject(SERVICE_TOKENS_REPOSITORY)
    private readonly tokens: ServiceTokensRepository,
    @Inject(TOKEN_CIPHER) private readonly cipher: TokenCipher,
    private readonly client: OAuthClient,
  ) {}

  async saveToken(
    userId: string,
    serviceId: string,
    token: TokenSet,
  ): Promise<void> {
    await this.tokens.saveToken({
      userId,
      serviceId,
      encryptedToken: this.cipher.encrypt(
        JSON.stringify({
          accessToken: token.accessToken,
          refreshToken: token.refreshToken,
        }),
        { userId, serviceId },
      ),
      expiresAt: token.expiresAt,
    });
  }

  /** A token that works now, refreshed first if needed. */
  async getToken(userId: string, serviceId: string): Promise<string> {
    const key = `${userId} ${serviceId}`;
    const running = this.refreshing.get(key);
    if (running) {
      return running;
    }
    const stored = await this.read(userId, serviceId);
    if (!isExpiring(stored.expiresAt)) {
      return stored.accessToken;
    }
    let refresh = this.refreshing.get(key);
    if (!refresh) {
      refresh = this.refresh(userId, serviceId).finally(() =>
        this.refreshing.delete(key),
      );
      this.refreshing.set(key, refresh);
    }
    return refresh;
  }

  private async refresh(userId: string, serviceId: string): Promise<string> {
    // Read again: another call may have just refreshed it.
    const stored = await this.read(userId, serviceId);
    if (!isExpiring(stored.expiresAt)) {
      return stored.accessToken;
    }
    const provider = findConfiguredProvider(serviceId);
    if (!provider || !stored.refreshToken) {
      throw new ServiceNotConnectedError(
        `The connection to ${serviceId} has expired: connect it again`,
      );
    }
    const renewed = await this.client.refresh(provider, stored.refreshToken);
    await this.saveToken(userId, serviceId, {
      ...renewed,
      // Not every provider sends it again.
      refreshToken: renewed.refreshToken ?? stored.refreshToken,
    });
    return renewed.accessToken;
  }

  private async read(userId: string, serviceId: string): Promise<TokenSet> {
    const stored = await this.tokens.findToken(userId, serviceId);
    if (!stored) {
      throw new ServiceNotConnectedError(`${serviceId} is not connected`);
    }
    const secret = JSON.parse(this.decrypt(stored)) as {
      accessToken: string;
      refreshToken?: string;
    };
    return {
      accessToken: secret.accessToken,
      refreshToken: secret.refreshToken,
      expiresAt: stored.expiresAt,
    };
  }

  private decrypt(stored: StoredServiceToken): string {
    try {
      return this.cipher.decrypt(stored.encryptedToken, stored);
    } catch (error) {
      if (!(error instanceof UnreadableTokenError)) {
        throw error;
      }
      throw new ServiceNotConnectedError(
        `The saved connection to ${stored.serviceId} was refused (${error.message}): connect it again`,
      );
    }
  }
}

function isExpiring(expiresAt: Date | undefined): boolean {
  return (
    expiresAt !== undefined &&
    expiresAt.getTime() - Date.now() <= EXPIRY_MARGIN_IN_MILLISECONDS
  );
}
