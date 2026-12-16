import type { WorkflowDefinition } from './definition/workflow-definition.js';

export interface Workflow {
  id: string;
  ownerId: string;
  name: string;
  enabled: boolean;
  definition: WorkflowDefinition;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewWorkflow {
  ownerId: string;
  name: string;
  definition: WorkflowDefinition;
}

// Where workflows are stored: PostgreSQL, one row per node (research 03), or
// memory when there is no database. Every read takes the owner, so a user can
// never reach another user's workflow by changing an id in the address.
export interface WorkflowsRepository {
  createWorkflow(workflow: NewWorkflow): Promise<Workflow>;
  listWorkflowsOfOwner(ownerId: string): Promise<Workflow[]>;
  listEnabledWorkflows(): Promise<Workflow[]>;
  findWorkflowOfOwner(
    ownerId: string,
    id: string,
  ): Promise<Workflow | undefined>;
  /** Answers undefined when the workflow does not exist or belongs to someone else. */
  setWorkflowEnabled(
    ownerId: string,
    id: string,
    enabled: boolean,
  ): Promise<Workflow | undefined>;
  deleteWorkflowsOfOwner(ownerId: string): Promise<void>;
}

export const WORKFLOWS_REPOSITORY = Symbol('WorkflowsRepository');
