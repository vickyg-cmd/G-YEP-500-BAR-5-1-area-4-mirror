import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  ServiceTokensRepository,
  StoredServiceToken,
} from './service-tokens.repository.js';

interface TokenRow {
  user_id: string;
  service_id: string;
  encrypted_token: Buffer;
  expires_at: Date | null;
}

@Injectable()
export class PostgresServiceTokensRepository implements ServiceTokensRepository {
  constructor(private readonly database: DataSource) {}

  async saveToken(token: StoredServiceToken): Promise<void> {
    await this.database.query(
      `INSERT INTO service_tokens (user_id, service_id, encrypted_token, expires_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, service_id) DO UPDATE
         SET encrypted_token = EXCLUDED.encrypted_token,
             expires_at = EXCLUDED.expires_at, updated_at = now()`,
      [
        token.userId,
        token.serviceId,
        token.encryptedToken,
        token.expiresAt ?? null,
      ],
    );
  }

  async findToken(
    userId: string,
    serviceId: string,
  ): Promise<StoredServiceToken | undefined> {
    const rows: TokenRow[] = await this.database.query(
      `SELECT user_id, service_id, encrypted_token, expires_at
       FROM service_tokens WHERE user_id = $1 AND service_id = $2`,
      [userId, serviceId],
    );
    return rows[0] && toToken(rows[0]);
  }

  async listAllTokens(): Promise<StoredServiceToken[]> {
    const rows: TokenRow[] = await this.database.query(
      'SELECT user_id, service_id, encrypted_token, expires_at FROM service_tokens',
    );
    return rows.map(toToken);
  }

  // The old bytes are compared: a token refreshed meanwhile is not lost.
  async replaceEncryptedToken(
    token: StoredServiceToken,
    encryptedToken: Buffer,
  ): Promise<void> {
    await this.database.query(
      `UPDATE service_tokens SET encrypted_token = $4
       WHERE user_id = $1 AND service_id = $2 AND encrypted_token = $3`,
      [token.userId, token.serviceId, token.encryptedToken, encryptedToken],
    );
  }

  async listConnectedServices(userId: string): Promise<string[]> {
    const rows: { service_id: string }[] = await this.database.query(
      `SELECT service_id FROM service_tokens WHERE user_id = $1 ORDER BY service_id`,
      [userId],
    );
    return rows.map((row) => row.service_id);
  }

  async deleteTokensOfUser(userId: string): Promise<void> {
    await this.database.query('DELETE FROM service_tokens WHERE user_id = $1', [
      userId,
    ]);
  }
}

function toToken(row: TokenRow): StoredServiceToken {
  return {
    userId: row.user_id,
    serviceId: row.service_id,
    encryptedToken: row.encrypted_token,
    expiresAt: row.expires_at ?? undefined,
  };
}
