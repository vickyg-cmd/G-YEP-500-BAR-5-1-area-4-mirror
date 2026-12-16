export interface StoredServiceToken {
  userId: string;
  serviceId: string;
  /** Made by the TokenCipher: nothing else reads it. */
  encryptedToken: Buffer;
  /** Missing when the service gave no date. */
  expiresAt: Date | undefined;
}

export interface ServiceTokensRepository {
  /** Replaces the token the user had for this service. */
  saveToken(token: StoredServiceToken): Promise<void>;
  findToken(
    userId: string,
    serviceId: string,
  ): Promise<StoredServiceToken | undefined>;
  /** Of every user. */
  listAllTokens(): Promise<StoredServiceToken[]>;
  /** Does nothing if the stored token is no longer this one. */
  replaceEncryptedToken(
    token: StoredServiceToken,
    encryptedToken: Buffer,
  ): Promise<void>;
  listConnectedServices(userId: string): Promise<string[]>;
  deleteTokensOfUser(userId: string): Promise<void>;
}

export const SERVICE_TOKENS_REPOSITORY = Symbol('ServiceTokensRepository');
