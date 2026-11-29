import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { invalidRequest, type ErrorDetail } from '../errors/invalid-request.js';
import { checkParameterValues } from '../nodes/check-parameters.js';
import { NodeRegistry } from '../nodes/node-registry.js';
import {
  RUNS_REPOSITORY,
  type Run,
  type RunsRepository,
} from '../runs/runs.repository.js';
import { validateWorkflow } from './definition/validate-workflow.js';
import {
  WORKFLOWS_REPOSITORY,
  type Workflow,
  type WorkflowsRepository,
} from './workflows.repository.js';

/** A workflow as the clients see it: who owns it is implied by the session. */
export type PublicWorkflow = Omit<Workflow, 'ownerId'>;
/** The list leaves out the definition, which can be long. */
export type WorkflowSummary = Omit<PublicWorkflow, 'definition'>;

// The same answer for "does not exist" and "belongs to someone else", so an id
// does not tell whether another user's workflow exists.
const WORKFLOW_NOT_FOUND = 'Workflow not found';

@Injectable()
export class WorkflowsService {
  constructor(
    @Inject(WORKFLOWS_REPOSITORY)
    private readonly workflows: WorkflowsRepository,
    @Inject(RUNS_REPOSITORY) private readonly runs: RunsRepository,
    private readonly registry: NodeRegistry,
  ) {}

  async createWorkflow(
    ownerId: string,
    name: string,
    definition: unknown,
  ): Promise<PublicWorkflow> {
    const result = validateWorkflow(definition, this.registry.catalogue);
    if (!result.ok) {
      throw invalidDefinition(result.errors);
    }
    // The values are checked once the shape is known to be right.
    const valueProblems = checkParameterValues(result.workflow, this.registry);
    if (valueProblems.length > 0) {
      throw invalidDefinition(valueProblems);
    }
    const workflow = await this.workflows.createWorkflow({
      ownerId,
      name,
      definition: result.workflow,
    });
    return toPublicWorkflow(workflow);
  }

  async listWorkflows(ownerId: string): Promise<WorkflowSummary[]> {
    const workflows = await this.workflows.listWorkflowsOfOwner(ownerId);
    return workflows.map(
      ({ ownerId: _owner, definition: _definition, ...summary }) => summary,
    );
  }

  async readWorkflow(ownerId: string, id: string): Promise<PublicWorkflow> {
    return toPublicWorkflow(await this.findOwnWorkflow(ownerId, id));
  }

  async setWorkflowEnabled(
    ownerId: string,
    id: string,
    enabled: boolean,
  ): Promise<PublicWorkflow> {
    const workflow = await this.workflows.setWorkflowEnabled(
      ownerId,
      id,
      enabled,
    );
    if (!workflow) {
      throw new NotFoundException(WORKFLOW_NOT_FOUND);
    }
    return toPublicWorkflow(workflow);
  }

  async listRuns(ownerId: string, id: string): Promise<Run[]> {
    const workflow = await this.findOwnWorkflow(ownerId, id);
    return this.runs.listRunsOfWorkflow(workflow.id);
  }

  private async findOwnWorkflow(
    ownerId: string,
    id: string,
  ): Promise<Workflow> {
    const workflow = await this.workflows.findWorkflowOfOwner(ownerId, id);
    if (!workflow) {
      throw new NotFoundException(WORKFLOW_NOT_FOUND);
    }
    return workflow;
  }
}

function invalidDefinition(errors: ErrorDetail[]) {
  return invalidRequest(
    'Invalid workflow',
    errors.map((error) => ({
      path: error.path ? `definition.${error.path}` : 'definition',
      message: error.message,
    })),
  );
}

function toPublicWorkflow({
  ownerId: _owner,
  ...workflow
}: Workflow): PublicWorkflow {
  return workflow;
}
