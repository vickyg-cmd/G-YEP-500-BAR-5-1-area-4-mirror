import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { WorkflowEngine } from '../engine/workflow-engine.js';
import { NodeRegistry } from '../nodes/node-registry.js';
import type { NodeContext, Occurrence } from '../nodes/node-type.js';
import {
  WORKFLOWS_REPOSITORY,
  type Workflow,
  type WorkflowsRepository,
} from '../workflows/workflows.repository.js';
import {
  HANDLED_EVENTS_REPOSITORY,
  type HandledEventsRepository,
} from './handled-events.repository.js';

export const CHECK_INTERVAL_IN_MILLISECONDS = 30_000;

@Injectable()
export class HookScheduler
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(HookScheduler.name);
  private checkTimer: NodeJS.Timeout | undefined;
  private isChecking = false;

  constructor(
    @Inject(WORKFLOWS_REPOSITORY)
    private readonly workflows: WorkflowsRepository,
    @Inject(HANDLED_EVENTS_REPOSITORY)
    private readonly handledEvents: HandledEventsRepository,
    private readonly registry: NodeRegistry,
    private readonly engine: WorkflowEngine,
  ) {}

  onApplicationBootstrap() {
    this.checkTimer = setInterval(
      () => void this.checkAllWorkflows(new Date()),
      CHECK_INTERVAL_IN_MILLISECONDS,
    );
    this.checkTimer.unref();
  }

  onApplicationShutdown() {
    clearInterval(this.checkTimer);
  }

  async checkAllWorkflows(now: Date): Promise<void> {
    if (this.isChecking) {
      return;
    }
    this.isChecking = true;
    try {
      const enabledWorkflows = await this.workflows.listEnabledWorkflows();
      for (const workflow of enabledWorkflows) {
        await this.checkWorkflow(workflow, now);
      }
    } finally {
      this.isChecking = false;
    }
  }

  private async checkWorkflow(workflow: Workflow, now: Date) {
    const context: NodeContext = { userId: workflow.ownerId, now };
    const occurrences = await this.findOccurrences(workflow, context);
    for (const occurrence of occurrences) {
      const isNewOccurrence = await this.handledEvents.recordIfNew(
        workflow.id,
        occurrence.id,
      );
      if (isNewOccurrence) {
        void this.startRun(workflow, occurrence, context);
      }
    }
  }

  private async findOccurrences(
    workflow: Workflow,
    context: NodeContext,
  ): Promise<Occurrence[]> {
    const trigger = workflow.definition.trigger;
    const triggerType = this.registry.findNodeType(trigger.type);
    if (triggerType?.kind !== 'trigger') {
      this.logger.warn(
        `Workflow ${workflow.id}: "${trigger.type}" is not a registered Action`,
      );
      return [];
    }
    try {
      return await triggerType.execute(trigger.params, context);
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error';
      this.logger.warn(`Workflow ${workflow.id}: its Action failed: ${reason}`);
      return [];
    }
  }

  private async startRun(
    workflow: Workflow,
    occurrence: Occurrence,
    context: NodeContext,
  ) {
    const result = await this.engine.run(
      workflow.definition,
      occurrence.values,
      context,
    );
    this.logger.log(
      `Workflow ${workflow.id}, event ${occurrence.id}: ${result.outcome}`,
    );
  }
}
