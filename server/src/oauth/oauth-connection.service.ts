import { randomBytes } from 'node:crypto';
import {
  BadGatewayException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { invalidRequest } from '../errors/invalid-request.js';
import { allowedRedirects, callbackAddress } from './oauth-addresses.js';
import {
  OAuthClient,
  TokenRequestError,
  type TokenSet,
} from './oauth-client.js';
import {
  findConfiguredProvider,
  OAUTH_PROVIDERS,
  type ConfiguredProvider,
} from './oauth-providers.js';
import { OAuthTokenService } from './oauth-token.service.js';
import {
  SERVICE_TOKENS_REPOSITORY,
  type ServiceTokensRepository,
} from './service-tokens.repository.js';

const STATE_LIFETIME_IN_MILLISECONDS = 10 * 60_000;

interface PendingConnection {
  userId: string;
  serviceId: string;
  redirectTo: string;
  expiresAt: number;
}

// The authorization code flow, in three steps:
// 1. the logged in client asks where to send the user (a "state" is created);
// 2. the provider sends the user back to our callback, which only passes the
//    code on to an allowed page of the client;
// 3. the client, logged in, gives us the code and the state.
// Step 3 needs the session of the user of step 1, so a link made by someone
// else cannot attach your account to theirs.
@Injectable()
export class OAuthConnectionService {
  private readonly logger = new Logger(OAuthConnectionService.name);
  // Ten minutes of memory: a restart only means clicking "Connect" again.
  private readonly pending = new Map<string, PendingConnection>();

  constructor(
    @Inject(SERVICE_TOKENS_REPOSITORY)
    private readonly tokens: ServiceTokensRepository,
    private readonly tokenService: OAuthTokenService,
    private readonly client: OAuthClient,
  ) {}

  async listServices(userId: string) {
    const connected = new Set(await this.tokens.listConnectedServices(userId));
    return OAUTH_PROVIDERS.map(({ id, name }) => ({
      id,
      name,
      available: findConfiguredProvider(id) !== undefined,
      connected: connected.has(id),
    }));
  }

  startConnection(userId: string, serviceId: string, redirectTo: string) {
    const provider = this.requireProvider(serviceId);
    if (!allowedRedirects().includes(redirectTo)) {
      const message = 'This redirect address is not allowed';
      throw invalidRequest(message, [{ path: 'redirectTo', message }]);
    }
    this.forgetExpired();
    const state = randomBytes(32).toString('base64url');
    this.pending.set(state, {
      userId,
      serviceId,
      redirectTo,
      expiresAt: Date.now() + STATE_LIFETIME_IN_MILLISECONDS,
    });
    const url = new URL(provider.authorizeUrl);
    url.search = new URLSearchParams({
      client_id: provider.clientId,
      redirect_uri: callbackAddress(serviceId),
      response_type: 'code',
      state,
      ...(provider.scope ? { scope: provider.scope } : {}),
      ...provider.extraAuthorizeParameters,
    }).toString();
    return { url: url.toString() };
  }

  /** Where to send the browser after the provider's answer. */
  returnAddress(serviceId: string, state: unknown, code: unknown): string {
    const pending = this.findPending(serviceId, state);
    const url = new URL(pending.redirectTo);
    url.searchParams.set('service', serviceId);
    if (typeof code === 'string' && code) {
      url.searchParams.set('code', code);
      url.searchParams.set('state', state as string);
    } else {
      // The user said no, or the provider failed.
      url.searchParams.set('error', 'not_connected');
      this.pending.delete(state as string);
    }
    return url.toString();
  }

  async finishConnection(
    userId: string,
    serviceId: string,
    code: string,
    state: string,
  ): Promise<void> {
    const provider = this.requireProvider(serviceId);
    this.findPending(serviceId, state, userId);
    // Before the call: a state works once.
    this.pending.delete(state);
    let token: TokenSet;
    try {
      token = await this.client.exchangeCode(
        provider,
        code,
        callbackAddress(serviceId),
      );
    } catch (error) {
      if (!(error instanceof TokenRequestError)) {
        throw error;
      }
      this.logger.warn(error.message);
      throw new BadGatewayException(
        `${provider.name} did not accept the connection: try again`,
      );
    }
    await this.tokenService.saveToken(userId, serviceId, token);
  }

  private requireProvider(serviceId: string): ConfiguredProvider {
    const provider = findConfiguredProvider(serviceId);
    if (!provider) {
      throw new NotFoundException('This service cannot be connected here');
    }
    return provider;
  }

  // One answer for every reason, so a guess learns nothing.
  private findPending(
    serviceId: string,
    state: unknown,
    userId?: string,
  ): PendingConnection {
    const pending =
      typeof state === 'string' ? this.pending.get(state) : undefined;
    if (
      !pending ||
      pending.expiresAt <= Date.now() ||
      pending.serviceId !== serviceId ||
      (userId !== undefined && pending.userId !== userId)
    ) {
      const message = 'This connection request is unknown or has expired';
      throw invalidRequest(message, [{ path: 'state', message }]);
    }
    return pending;
  }

  private forgetExpired() {
    for (const [state, pending] of this.pending) {
      if (pending.expiresAt <= Date.now()) {
        this.pending.delete(state);
      }
    }
  }
}
