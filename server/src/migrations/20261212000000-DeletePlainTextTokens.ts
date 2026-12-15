import { MigrationInterface, QueryRunner } from 'typeorm';

// Tokens saved before #132 are JSON anyone can read, so they start with "{".
// The server refuses them now: their users connect the service again.
export class DeletePlainTextTokens20261212000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM service_tokens
      WHERE substring(encrypted_token FROM 1 FOR 1) = '\\x7b'::bytea
    `);
  }

  // Nothing to bring back.
  async down(): Promise<void> {}
}
