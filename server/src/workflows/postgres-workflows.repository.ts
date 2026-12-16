import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import type {
  ConditionDefinition,
  NodeDefinition,
  WorkflowDefinition,
} from './definition/workflow-definition.js';
import type {
  NewWorkflow,
  Workflow,
  WorkflowsRepository,
} from './workflows.repository.js';

type Kind = 'trigger' | 'reaction' | 'condition';
type Branch = 'main' | 'then' | 'else';

interface WorkflowRow {
  id: string;
  owner_id: string;
  name: string;
  enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

interface NodeRow {
  workflow_id: string;
  kind: Kind;
  branch: Branch;
  position: number;
  node_id: string | null;
  type: string;
  params: Record<string, string>;
}

type NewNodeRow = Omit<NodeRow, 'workflow_id'>;

const CONDITION_TYPE = 'condition';
const WORKFLOW_COLUMNS = 'id, owner_id, name, enabled, created_at, updated_at';

// Workflows one row per node (research 03): the trigger at position 0 of the
// main chain, then the steps, then the condition, whose reactions sit in the
// "then" and "else" branches. A workflow and its nodes are saved in one
// transaction, so a failure never leaves half a workflow.
@Injectable()
export class PostgresWorkflowsRepository implements WorkflowsRepository {
  constructor(private readonly database: DataSource) {}

  createWorkflow(newWorkflow: NewWorkflow): Promise<Workflow> {
    return this.database.transaction(async (transaction) => {
      const now = new Date();
      const rows: WorkflowRow[] = await transaction.query(
        `INSERT INTO workflows (owner_id, name, enabled, created_at, updated_at)
         VALUES ($1, $2, true, $3, $3)
         RETURNING ${WORKFLOW_COLUMNS}`,
        [newWorkflow.ownerId, newWorkflow.name, now],
      );
      const workflow = rows[0]!;
      await insertNodes(
        transaction,
        workflow.id,
        toNodeRows(newWorkflow.definition),
      );
      return toWorkflow(workflow, structuredClone(newWorkflow.definition));
    });
  }

  async listWorkflowsOfOwner(ownerId: string): Promise<Workflow[]> {
    const rows: WorkflowRow[] = await this.database.query(
      `SELECT ${WORKFLOW_COLUMNS} FROM workflows
       WHERE owner_id = $1 ORDER BY created_at, id`,
      [ownerId],
    );
    return this.withDefinitions(rows);
  }

  async listEnabledWorkflows(): Promise<Workflow[]> {
    const rows: WorkflowRow[] = await this.database.query(
      `SELECT ${WORKFLOW_COLUMNS} FROM workflows WHERE enabled ORDER BY created_at, id`,
    );
    return this.withDefinitions(rows);
  }

  async findWorkflowOfOwner(
    ownerId: string,
    id: string,
  ): Promise<Workflow | undefined> {
    // The owner is part of the WHERE: another user's id finds nothing.
    const rows: WorkflowRow[] = await this.database.query(
      `SELECT ${WORKFLOW_COLUMNS} FROM workflows WHERE id = $1 AND owner_id = $2`,
      [id, ownerId],
    );
    const [workflow] = await this.withDefinitions(rows);
    return workflow;
  }

  async setWorkflowEnabled(
    ownerId: string,
    id: string,
    enabled: boolean,
  ): Promise<Workflow | undefined> {
    // With RETURNING, pg answers [rows, affected count] for an UPDATE.
    const [rows]: [WorkflowRow[], number] = await this.database.query(
      `UPDATE workflows SET enabled = $3, updated_at = $4
       WHERE id = $1 AND owner_id = $2
       RETURNING ${WORKFLOW_COLUMNS}`,
      [id, ownerId, enabled, new Date()],
    );
    const [workflow] = await this.withDefinitions(rows);
    return workflow;
  }

  /** Reads the nodes of all these workflows in one query, not one per workflow. */
  private async withDefinitions(rows: WorkflowRow[]): Promise<Workflow[]> {
    if (rows.length === 0) {
      return [];
    }
    const nodes: NodeRow[] = await this.database.query(
      `SELECT workflow_id, kind, branch, position, node_id, type, params
       FROM workflow_nodes WHERE workflow_id = ANY($1::uuid[])
       ORDER BY workflow_id, branch, position`,
      [rows.map((row) => row.id)],
    );
    return rows.map((row) =>
      toWorkflow(
        row,
        toDefinition(nodes.filter((node) => node.workflow_id === row.id)),
      ),
    );
  }

  async deleteWorkflowsOfOwner(ownerId: string): Promise<void> {
    await this.database.query('DELETE FROM workflows WHERE owner_id = $1', [
      ownerId,
    ]);
  }
}

function toNodeRows(definition: WorkflowDefinition): NewNodeRow[] {
  const reaction = (branch: Branch) => (node: NodeDefinition, index: number) =>
    nodeRow('reaction', branch, index, node);
  const rows: NewNodeRow[] = [
    nodeRow('trigger', 'main', 0, definition.trigger),
    // The steps come right after the trigger.
    ...definition.steps.map((node, index) =>
      nodeRow('reaction', 'main', index + 1, node),
    ),
  ];
  const condition = definition.condition;
  if (condition) {
    rows.push(
      {
        kind: 'condition',
        branch: 'main',
        position: definition.steps.length + 1,
        node_id: null,
        type: CONDITION_TYPE,
        params: {
          left: condition.left,
          operator: condition.operator,
          right: condition.right,
        },
      },
      ...condition.then.map(reaction('then')),
      ...condition.else.map(reaction('else')),
    );
  }
  return rows;
}

function nodeRow(
  kind: Kind,
  branch: Branch,
  position: number,
  node: NodeDefinition,
): NewNodeRow {
  return {
    kind,
    branch,
    position,
    node_id: node.id,
    type: node.type,
    params: node.params,
  };
}

async function insertNodes(
  transaction: EntityManager,
  workflowId: string,
  nodes: NewNodeRow[],
): Promise<void> {
  const COLUMNS_PER_ROW = 7;
  const placeholders = nodes.map((_, row) => {
    const first = row * COLUMNS_PER_ROW;
    return `($${first + 1}, $${first + 2}, $${first + 3}, $${first + 4}, $${first + 5}, $${first + 6}, $${first + 7}::jsonb)`;
  });
  const values = nodes.flatMap((node) => [
    workflowId,
    node.kind,
    node.branch,
    node.position,
    node.node_id,
    node.type,
    JSON.stringify(node.params),
  ]);
  await transaction.query(
    `INSERT INTO workflow_nodes (workflow_id, kind, branch, position, node_id, type, params)
     VALUES ${placeholders.join(', ')}`,
    values,
  );
}

function toDefinition(nodes: NodeRow[]): WorkflowDefinition {
  const inBranch = (branch: Branch) =>
    nodes
      .filter((node) => node.branch === branch)
      .sort((a, b) => a.position - b.position);
  const main = inBranch('main');
  const trigger = main.find((node) => node.kind === 'trigger');
  if (!trigger) {
    // The migration's constraints make this impossible for a saved workflow.
    throw new Error('a stored workflow has no trigger');
  }
  const definition: WorkflowDefinition = {
    trigger: toNode(trigger),
    steps: main.filter((node) => node.kind === 'reaction').map(toNode),
  };
  const condition = main.find((node) => node.kind === 'condition');
  if (condition) {
    definition.condition = {
      left: condition.params.left!,
      operator: condition.params.operator as ConditionDefinition['operator'],
      right: condition.params.right!,
      // "then" is a list, never a function, so this is not a Promise
      // (see ConditionDefinition). The shape is the API's, so the name stays.
      // oxlint-disable-next-line unicorn/no-thenable
      then: inBranch('then').map(toNode),
      else: inBranch('else').map(toNode),
    };
  }
  return definition;
}

function toNode(row: NodeRow): NodeDefinition {
  return { id: row.node_id!, type: row.type, params: row.params };
}

function toWorkflow(
  row: WorkflowRow,
  definition: WorkflowDefinition,
): Workflow {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    enabled: row.enabled,
    definition,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
