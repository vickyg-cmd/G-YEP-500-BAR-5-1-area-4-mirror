import { MigrationInterface, QueryRunner } from 'typeorm';

// Run records, so the history and the metrics survive a restart. A run is
// always read whole, so its nodes stay together in one column; JSON and not
// JSONB, to give back exactly what the engine saved. A deleted workflow, and so
// a deleted user, takes its runs with it (ON DELETE CASCADE).
export class CreateRuns20261205000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE runs (
        id           UUID PRIMARY KEY,
        workflow_id  UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
        started_at   TIMESTAMPTZ NOT NULL,
        finished_at  TIMESTAMPTZ,
        outcome      TEXT NOT NULL CHECK (outcome IN ('running', 'succeeded', 'failed')),
        nodes        JSON NOT NULL,
        condition    JSON,
        -- only a run still going has no end
        CHECK ((outcome = 'running') = (finished_at IS NULL))
      )
    `);
    await queryRunner.query(
      `CREATE INDEX runs_by_workflow ON runs (workflow_id, started_at DESC)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE runs`);
  }
}
