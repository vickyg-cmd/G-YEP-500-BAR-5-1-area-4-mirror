import { randomUUID } from 'node:crypto';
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
  RUNS_REPOSITORY,
  type RunsRepository,
} from '../runs/runs.repository.js';
import { OAuthTokenService } from '../oauth/oauth-token.service.js';
import {
  WORKFLOWS_REPOSITORY,
  type Workflow,
  type WorkflowsRepository,
} from '../workflows/workflows.repository.js';
import {
  HANDLED_EVENTS_REPOSITORY,
  type HandledEventsRepository,
} from './handled-events.repository.js';
import {
  DEFAULT_HOOK_SETTINGS,
  HOOK_SETTINGS,
  type HookSettings,
} from './hook-settings.js';
import { withTimeout } from './with-timeout.js';

const MILLISECONDS_PER_SECOND = 1000;
/** Recorded like an event once an Action was checked: no event has this id. */
const FIRST_CHECK = 'first-check';

@Injectable()
export class HookScheduler
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(HookScheduler.name);
  private checkTimer: NodeJS.Timeout | undefined;
  private isChecking = false;
  private lastTickAt: Date | undefined;
  private lastCompletedTickAt: Date | undefined;

  constructor(
    @Inject(WORKFLOWS_REPOSITORY)
    private readonly workflows: WorkflowsRepository,
    @Inject(HANDLED_EVENTS_REPOSITORY)
    private readonly handledEvents: HandledEventsRepository,
    @Inject(RUNS_REPOSITORY)
    private readonly runs: RunsRepository,
    private readonly registry: NodeRegistry,
    private readonly engine: WorkflowEngine,
    @Inject(HOOK_SETTINGS)
    private readonly settings: HookSettings = DEFAULT_HOOK_SETTINGS,
    private readonly tokens?: OAuthTokenService,
  ) {}

  onApplicationBootstrap() {
    this.checkTimer = setInterval(() => {
      this.lastTickAt = new Date();
      void this.checkAllWorkflows(this.lastTickAt);
    }, this.settings.checkIntervalInSeconds * MILLISECONDS_PER_SECOND);
    this.checkTimer.unref();
  }

  onApplicationShutdown() {
    clearInterval(this.checkTimer);
    this.checkTimer = undefined;
  }

  getStatus(): {
    running: boolean;
    lastTickAt: Date | undefined;
    lastCompletedTickAt: Date | undefined;
    checkIntervalInSeconds: number;
  } {
    return {
      running: this.checkTimer !== undefined,
      lastTickAt: this.lastTickAt,
      lastCompletedTickAt: this.lastCompletedTickAt,
      checkIntervalInSeconds: this.settings.checkIntervalInSeconds,
    };
  }

  async checkAllWorkflows(now: Date): Promise<void> {
    if (this.isChecking) {
      return;
    }
    this.isChecking = true;
    try {
      const enabledWorkflows = await this.workflows.listEnabledWorkflows();
      for (const workflow of enabledWorkflows) {
        await this.checkWorkflowSafely(workflow, now);
      }
    } catch (error) {
      this.logger.error(
        `The enabled workflows could not be listed: ${describeError(error)}`,
      );
    } finally {
      this.isChecking = false;
      this.lastCompletedTickAt = new Date();
    }
  }

  private async checkWorkflowSafely(workflow: Workflow, now: Date) {
    try {
      await this.checkWorkflow(workflow, now);
    } catch (error) {
      this.logger.error(
        `Workflow ${workflow.id} could not be checked: ${describeError(error)}`,
      );
    }
  }

  private async checkWorkflow(workflow: Workflow, now: Date) {
    const tokens = this.tokens;
    const context: NodeContext = {
      userId: workflow.ownerId,
      now,
      // Tied to the owner here: a node cannot ask for someone else's token.
      ...(tokens && {
        getToken: (serviceId: string) =>
          tokens.getToken(workflow.ownerId, serviceId),
      }),
    };
    const triggerType = this.registry.findNodeType(
      workflow.definition.trigger.type,
    );
    const occurrences = await this.findOccurrences(workflow, context);
    if (!occurrences) {
      return;
    }
    const isFirstCheck =
      triggerType?.kind === 'trigger' &&
      triggerType.skipsOlderEvents === true &&
      (await this.handledEvents.recordIfNew(workflow.id, FIRST_CHECK));
    for (const occurrence of occurrences) {
      const isNewOccurrence = await this.handledEvents.recordIfNew(
        workflow.id,
        occurrence.id,
      );
      // Recorded all the same, so a later check does not take it for new.
      const isOlderThanWorkflow =
        isFirstCheck &&
        (!occurrence.happenedAt || occurrence.happenedAt < workflow.createdAt);
      if (isNewOccurrence && !isOlderThanWorkflow) {
        void this.startRun(workflow, occurrence, context);
      }
    }
  }

  /** Undefined when the Action could not be checked. */
  private async findOccurrences(
    workflow: Workflow,
    context: NodeContext,
  ): Promise<Occurrence[] | undefined> {
    const trigger = workflow.definition.trigger;
    const triggerType = this.registry.findNodeType(trigger.type);
    if (triggerType?.kind !== 'trigger') {
      this.logger.warn(
        `Workflow ${workflow.id}: "${trigger.type}" is not a registered Action`,
      );
      return undefined;
    }
    try {
      return await withTimeout(
        triggerType.execute(trigger.params, context),
        this.settings.actionTimeoutInSeconds * MILLISECONDS_PER_SECOND,
        `no answer within ${this.settings.actionTimeoutInSeconds} seconds`,
      );
    } catch (error) {
      this.logger.warn(
        `Workflow ${workflow.id}: its Action failed: ${describeError(error)}`,
      );
      return undefined;
    }
  }

  private async startRun(
    workflow: Workflow,
    occurrence: Occurrence,
    context: NodeContext,
  ) {
    const id = randomUUID();
    const startedAt = new Date();
    try {
      await this.runs.saveRun({
        id,
        workflowId: workflow.id,
        startedAt,
        finishedAt: undefined,
        outcome: 'running',
        nodes: [],
      });
      const result = await this.engine.run(
        workflow.definition,
        occurrence.values,
        context,
      );
      await this.runs.saveRun({
        id,
        workflowId: workflow.id,
        startedAt,
        finishedAt: new Date(),
        outcome: result.outcome,
        nodes: result.nodes,
        condition: result.condition,
      });
      this.logger.log(
        `Workflow ${workflow.id}, event ${occurrence.id}: ${result.outcome}`,
      );
    } catch (error) {
      this.logger.error(
        `Workflow ${workflow.id}, event ${occurrence.id}: the run stopped: ${describeError(error)}`,
      );
    }
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'unknown error';
}
