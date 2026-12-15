import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  OAuthClient,
  TokenRequestError,
  type TokenSet,
} from './oauth-client.js';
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
  private readonly logger = new Logger(OAuthTokenService.name);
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

  listConnectedServices(userId: string): Promise<string[]> {
    return this.tokens.listConnectedServices(userId);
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

  /**
   * Ends our access to every service of a user, then forgets the tokens.
   * Answers the services that did not confirm: our copy of their token is
   * destroyed all the same, so a provider that is down cannot block the user.
   */
  async revokeAllTokens(userId: string): Promise<string[]> {
    const services = await this.tokens.listConnectedServices(userId);
    const confirmed = await Promise.all(
      services.map((serviceId) => this.revokeToken(userId, serviceId)),
    );
    await this.tokens.deleteTokensOfUser(userId);
    return services.filter((_service, index) => !confirmed[index]);
  }

  private async revokeToken(
    userId: string,
    serviceId: string,
  ): Promise<boolean> {
    try {
      const provider = findConfiguredProvider(serviceId);
      if (!provider) {
        return false;
      }
      // Refreshed if needed: an expired token cannot be used to revoke.
      await this.client.revoke(
        provider,
        await this.getToken(userId, serviceId),
      );
      return true;
    } catch (error) {
      // Only our own messages: they never hold a token.
      const isSafeToLog =
        error instanceof TokenRequestError ||
        error instanceof ServiceNotConnectedError;
      this.logger.warn(
        `A ${serviceId} token was not revoked: ${isSafeToLog ? error.message : 'unexpected error'}`,
      );
      return false;
    }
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
