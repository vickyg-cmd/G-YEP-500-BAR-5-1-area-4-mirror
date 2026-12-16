import { MigrationInterface, QueryRunner } from 'typeorm';

// The tokens a user gave us for a third-party service (#123). The column holds
// bytes from the start, so encrypting them (#132) needs no new migration. A
// deleted user takes their tokens with them (ON DELETE CASCADE).
export class CreateServiceTokens20261206000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE service_tokens (
        user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        service_id       TEXT NOT NULL,
        encrypted_token  BYTEA NOT NULL,
        -- When the access token stops working; NULL if the service gave no date.
        expires_at       TIMESTAMPTZ,
        updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, service_id)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE service_tokens`);
  }
}
