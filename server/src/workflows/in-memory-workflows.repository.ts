import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  NewWorkflow,
  Workflow,
  WorkflowsRepository,
} from './workflows.repository.js';

// Used when DB_HOST is not set, as in the tests: workflows are lost when the
// server stops. With a database, PostgresWorkflowsRepository is used.
@Injectable()
export class InMemoryWorkflowsRepository implements WorkflowsRepository {
  private readonly workflowsById = new Map<string, Workflow>();

  createWorkflow(newWorkflow: NewWorkflow): Promise<Workflow> {
    const now = new Date();
    const workflow: Workflow = {
      id: randomUUID(),
      ownerId: newWorkflow.ownerId,
      name: newWorkflow.name,
      enabled: true,
      // A copy, so a later change to the request object cannot change what is stored.
      definition: structuredClone(newWorkflow.definition),
      createdAt: now,
      updatedAt: now,
    };
    this.workflowsById.set(workflow.id, workflow);
    return Promise.resolve(structuredClone(workflow));
  }

  listWorkflowsOfOwner(ownerId: string): Promise<Workflow[]> {
    const workflows = [...this.workflowsById.values()]
      .filter((workflow) => workflow.ownerId === ownerId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return Promise.resolve(structuredClone(workflows));
  }

  listEnabledWorkflows(): Promise<Workflow[]> {
    const workflows = [...this.workflowsById.values()].filter(
      (workflow) => workflow.enabled,
    );
    return Promise.resolve(structuredClone(workflows));
  }

  findWorkflowOfOwner(
    ownerId: string,
    id: string,
  ): Promise<Workflow | undefined> {
    const workflow = this.findStoredWorkflow(ownerId, id);
    return Promise.resolve(workflow && structuredClone(workflow));
  }

  setWorkflowEnabled(
    ownerId: string,
    id: string,
    enabled: boolean,
  ): Promise<Workflow | undefined> {
    const workflow = this.findStoredWorkflow(ownerId, id);
    if (workflow) {
      workflow.enabled = enabled;
      workflow.updatedAt = new Date();
    }
    return Promise.resolve(workflow && structuredClone(workflow));
  }

  deleteWorkflowsOfOwner(ownerId: string): Promise<void> {
    for (const workflow of this.workflowsById.values()) {
      if (workflow.ownerId === ownerId) {
        this.workflowsById.delete(workflow.id);
      }
    }
    return Promise.resolve();
  }

  private findStoredWorkflow(ownerId: string, id: string) {
    const workflow = this.workflowsById.get(id);
    return workflow?.ownerId === ownerId ? workflow : undefined;
  }
}
