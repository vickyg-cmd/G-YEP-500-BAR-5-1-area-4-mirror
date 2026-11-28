import { Injectable } from '@nestjs/common';
import { NodeRegistry } from '../nodes/node-registry.js';
import type { NodeContext, PublishedValues } from '../nodes/node-type.js';
import type { Run, RunCondition, RunNode } from '../runs/runs.repository.js';
import { substitute } from '../workflows/definition/substitute.js';
import type {
  ConditionDefinition,
  NodeDefinition,
  WorkflowDefinition,
} from '../workflows/definition/workflow-definition.js';

/** What happened during one run. The caller adds the ids and times, and saves it. */
export interface RunResult {
  outcome: Exclude<Run['outcome'], 'running'>;
  /** The trigger, then every reaction that was reached, in order. */
  nodes: RunNode[];
  condition?: RunCondition;
}

/** Values published so far: node id -> key -> value. A Map, never a plain object. */
type Values = Map<string, Map<string, string>>;

// Walks one workflow once its Action fired. It only knows the node interface, so
// a new node type needs no change here. It never throws: a failure is part of
// the result.
@Injectable()
export class WorkflowEngine {
  constructor(private readonly registry: NodeRegistry) {}

  async run(
    workflow: WorkflowDefinition,
    triggerValues: PublishedValues,
    context: NodeContext,
  ): Promise<RunResult> {
    const values: Values = new Map();
    const result: RunResult = { outcome: 'succeeded', nodes: [] };

    this.recordTrigger(workflow.trigger, triggerValues, values, result);

    if (!(await this.runChain(workflow.steps, values, context, result))) {
      return { ...result, outcome: 'failed' };
    }

    if (workflow.condition) {
      result.condition = evaluateCondition(workflow.condition, values);
      if (result.condition.result === undefined) {
        return { ...result, outcome: 'failed' };
      }
      const branch = result.condition.result
        ? workflow.condition.then
        : workflow.condition.else;
      if (!(await this.runChain(branch, values, context, result))) {
        return { ...result, outcome: 'failed' };
      }
    }

    return result;
  }

  private recordTrigger(
    trigger: NodeDefinition,
    triggerValues: PublishedValues,
    values: Values,
    result: RunResult,
  ) {
    const publishes = this.registry.findNodeType(trigger.type)?.publishes ?? [];
    const published = keepDeclaredValues(publishes, triggerValues);
    values.set(trigger.id, published);
    result.nodes.push({
      nodeId: trigger.id,
      input: { ...trigger.params },
      output: Object.fromEntries(published),
    });
  }

  /** Runs reactions in order. Answers false as soon as one fails. */
  private async runChain(
    nodes: readonly NodeDefinition[],
    values: Values,
    context: NodeContext,
    result: RunResult,
  ): Promise<boolean> {
    for (const node of nodes) {
      const record = await this.runReaction(node, values, context);
      result.nodes.push(record);
      if (record.error !== undefined) {
        return false;
      }
    }
    return true;
  }

  private async runReaction(
    node: NodeDefinition,
    values: Values,
    context: NodeContext,
  ): Promise<RunNode> {
    const { input, missing } = fillParameters(node.params, values);
    const failed = (error: string): RunNode => ({
      nodeId: node.id,
      input,
      output: {},
      error,
    });

    // The rule for a missing value: the node does not run.
    if (missing.length > 0) {
      return failed(describeMissing(missing));
    }
    const nodeType = this.registry.findNodeType(node.type);
    if (nodeType?.kind !== 'reaction') {
      return failed(`"${node.type}" is not a registered REAction`);
    }

    try {
      const answer = await nodeType.execute(input, context);
      const published = keepDeclaredValues(nodeType.publishes, answer);
      values.set(node.id, published);
      return {
        nodeId: node.id,
        input,
        output: Object.fromEntries(published),
      };
    } catch (error) {
      return failed(error instanceof Error ? error.message : 'The node failed');
    }
  }
}

/** Replaces the placeholders of every parameter. A parameter with a missing value keeps its text. */
function fillParameters(
  parameters: Readonly<Record<string, string>>,
  values: Values,
) {
  const missing = new Set<string>();
  const input = Object.fromEntries(
    Object.entries(parameters).map(([name, template]) => {
      const filled = substitute(template, values);
      if (filled.ok) {
        return [name, filled.text];
      }
      filled.missing.forEach((path) => missing.add(path));
      return [name, template];
    }),
  );
  return { input, missing: [...missing] };
}

// Only declared keys with a text value are published, whatever a node answers.
function keepDeclaredValues(
  declaredKeys: readonly string[],
  answer: PublishedValues,
): Map<string, string> {
  const published = new Map<string, string>();
  for (const key of declaredKeys) {
    const value: unknown = Object.hasOwn(answer, key) ? answer[key] : undefined;
    if (typeof value === 'string') {
      published.set(key, value);
    }
  }
  return published;
}

function evaluateCondition(
  condition: ConditionDefinition,
  values: Values,
): RunCondition {
  const [nodeId, key] = condition.left.trim().split('.');
  const left = values.get(nodeId!)?.get(key!);
  if (left === undefined) {
    return { error: describeMissing([condition.left]) };
  }
  return {
    result:
      condition.operator === 'equals'
        ? left === condition.right
        : left.includes(condition.right),
  };
}

function describeMissing(paths: string[]): string {
  return `Missing value: ${paths.join(', ')}`;
}
