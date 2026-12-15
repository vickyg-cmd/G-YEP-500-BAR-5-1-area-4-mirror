import { Injectable } from '@nestjs/common';
import type {
  ServiceTokensRepository,
  StoredServiceToken,
} from './service-tokens.repository.js';

@Injectable()
export class InMemoryServiceTokensRepository implements ServiceTokensRepository {
  private readonly tokens = new Map<string, StoredServiceToken>();

  saveToken(token: StoredServiceToken): Promise<void> {
    this.tokens.set(`${token.userId} ${token.serviceId}`, { ...token });
    return Promise.resolve();
  }

  findToken(
    userId: string,
    serviceId: string,
  ): Promise<StoredServiceToken | undefined> {
    const token = this.tokens.get(`${userId} ${serviceId}`);
    return Promise.resolve(token && { ...token });
  }

  listAllTokens(): Promise<StoredServiceToken[]> {
    return Promise.resolve(
      [...this.tokens.values()].map((token) => ({ ...token })),
    );
  }

  replaceEncryptedToken(
    { userId, serviceId, encryptedToken: old }: StoredServiceToken,
    encryptedToken: Buffer,
  ): Promise<void> {
    const stored = this.tokens.get(`${userId} ${serviceId}`);
    if (stored?.encryptedToken.equals(old)) {
      stored.encryptedToken = encryptedToken;
    }
    return Promise.resolve();
  }

  listConnectedServices(userId: string): Promise<string[]> {
    return Promise.resolve(
      [...this.tokens.values()]
        .filter((token) => token.userId === userId)
        .map((token) => token.serviceId)
        .sort((a, b) => a.localeCompare(b)),
    );
  }

  deleteTokensOfUser(userId: string): Promise<void> {
    for (const [key, token] of this.tokens) {
      if (token.userId === userId) {
        this.tokens.delete(key);
      }
    }
    return Promise.resolve();
  }
}
