import { MigrationInterface, QueryRunner } from 'typeorm';

// Sessions, and workflows stored one row per node (research 03). The database
// itself refuses a broken workflow even if our validation has a bug: a second
// trigger, a trigger that is not first, a condition inside a branch, two nodes
// at the same place. Everything a user owns goes with them (ON DELETE CASCADE).
export class CreateSessionsAndWorkflows20261130000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE sessions (
        -- SHA-256 of the token: the token itself is never stored.
        token_hash  TEXT PRIMARY KEY,
        user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at  TIMESTAMPTZ NOT NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX sessions_by_expiry ON sessions (expires_at)`,
    );

    await queryRunner.query(`
      CREATE TABLE workflows (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        owner_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name        TEXT NOT NULL,
        enabled     BOOLEAN NOT NULL DEFAULT true,
        created_at  TIMESTAMPTZ NOT NULL,
        updated_at  TIMESTAMPTZ NOT NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX workflows_by_owner ON workflows (owner_id, created_at)`,
    );
    // The hook scheduler lists the enabled workflows every check.
    await queryRunner.query(
      `CREATE INDEX enabled_workflows ON workflows (id) WHERE enabled`,
    );

    await queryRunner.query(`
      CREATE TABLE workflow_nodes (
        id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        workflow_id  UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
        kind         TEXT NOT NULL CHECK (kind IN ('trigger', 'reaction', 'condition')),
        branch       TEXT NOT NULL CHECK (branch IN ('main', 'then', 'else')),
        position     INT NOT NULL CHECK (position >= 0),
        -- The id the user gave the node ("trigger", "reaction_1"), read in
        -- {{ <node id>.<key> }}. A condition has none.
        node_id      TEXT,
        -- The node type ("timer.every_minutes"), or "condition".
        type         TEXT NOT NULL,
        -- A node's parameters, or a condition's left, operator and right.
        params       JSONB NOT NULL DEFAULT '{}',
        UNIQUE (workflow_id, branch, position),
        UNIQUE (workflow_id, node_id),
        -- the trigger is always the first node of the main chain
        CHECK (kind <> 'trigger' OR (branch = 'main' AND position = 0)),
        -- a condition only sits in the main chain, so it can never be nested
        CHECK (kind <> 'condition' OR branch = 'main'),
        -- every node has an id, except the condition
        CHECK ((kind = 'condition') = (node_id IS NULL)),
        CHECK (jsonb_typeof(params) = 'object')
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX one_trigger ON workflow_nodes (workflow_id) WHERE kind = 'trigger'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX one_condition ON workflow_nodes (workflow_id) WHERE kind = 'condition'`,
    );
    await queryRunner.query(
      `CREATE INDEX nodes_by_type ON workflow_nodes (type)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE workflow_nodes`);
    await queryRunner.query(`DROP TABLE workflows`);
    await queryRunner.query(`DROP TABLE sessions`);
  }
}
