import type { Texts } from '../translations/english.ts';
import type { Flow, FlowNode } from './FlowGraph.tsx';
import { nodeName, serviceName, serviceOf } from './node-names.ts';
import type { DefinitionNode, Run, WorkflowDefinition } from './workflow-types.ts';

export const CONDITION_ID = 'condition';

/**
 * The drawing of one run. Without a definition, or for a node the definition no
 * longer has, the run's own node ids are used.
 */
export function runFlow(definition: WorkflowDefinition | undefined, run: Run, texts: Texts): Flow | undefined {
  const status = (id: string): FlowNode['status'] => {
    const ran = run.nodes.find((node) => node.nodeId === id);
    if (!ran) {
      return { tone: 'neutral', text: texts.workflowPage.skipped };
    }
    return ran.error
      ? { tone: 'danger', text: texts.workflowPage.outcome.failed }
      : { tone: 'success', text: texts.workflowPage.outcome.succeeded };
  };

  const known = definition
    ? [
        definition.trigger,
        ...definition.steps,
        ...(definition.condition?.then ?? []),
        ...(definition.condition?.else ?? []),
      ].map((node) => node.id)
    : [];
  const isCurrent = definition && run.nodes.every((node) => known.includes(node.nodeId));

  if (!isCurrent) {
    const [first, ...rest] = run.nodes.map((node) => ({
      id: node.nodeId,
      service: '',
      kind: texts.workflowPage.step,
      label: node.nodeId,
      status: status(node.nodeId),
      reached: true,
    }));
    return first && { trigger: first, steps: rest };
  }

  const draw = (node: DefinitionNode): FlowNode => ({
    id: node.id,
    service: serviceOf(node.type),
    kind: serviceName(node.type),
    label: nodeName(node.type),
    status: status(node.id),
    reached: run.nodes.some((ran) => ran.nodeId === node.id),
  });
  const { condition } = definition;
  return {
    // The trigger started the run, whether or not the run lists it.
    trigger: {
      ...draw(definition.trigger),
      status: { tone: 'success', text: texts.workflowPage.outcome.succeeded },
      reached: true,
    },
    steps: definition.steps.map(draw),
    condition: condition && {
      node: {
        id: CONDITION_ID,
        kind: texts.workflowPage.condition,
        label: `${condition.left} ${condition.operator} "${condition.right}"`,
        reached: run.condition !== undefined,
      },
      then: condition.then.map(draw),
      otherwise: condition.else.map(draw),
    },
  };
}
