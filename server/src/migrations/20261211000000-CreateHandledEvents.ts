import { MigrationInterface, QueryRunner } from 'typeorm';

// The events each workflow already handled, so a restart does not run it again
// for an old one. A deleted workflow, and so a deleted user, takes them along.
export class CreateHandledEvents20261211000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE handled_events (
        workflow_id    UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
        occurrence_id  TEXT NOT NULL,
        handled_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (workflow_id, occurrence_id)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE handled_events`);
  }
}
