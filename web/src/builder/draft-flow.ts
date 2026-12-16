import type { Texts } from '../translations/english.ts';
import type { Flow, FlowNode } from '../workflows/FlowGraph.tsx';
import { nodeName, serviceName, serviceOf } from '../workflows/node-names.ts';
import { CONDITION_ID } from '../workflows/run-flow.ts';
import type { DraftNode, WorkflowDraft } from './workflow-draft.ts';

export function draftFlow(draft: WorkflowDraft, texts: Texts): Flow {
  const draw = (node: DraftNode): FlowNode =>
    node.type === ''
      ? { id: node.id, kind: texts.workflowPage.step, label: texts.builderPage.notFilled }
      : {
          id: node.id,
          service: serviceOf(node.type),
          kind: serviceName(node.type),
          label: nodeName(node.type),
        };
  const { condition } = draft;
  return {
    trigger: draw(draft.trigger),
    steps: draft.steps.map(draw),
    condition: condition && {
      node: {
        id: CONDITION_ID,
        kind: texts.builderPage.condition,
        label:
          condition.left === ''
            ? texts.builderPage.notFilled
            : `${condition.left} ${condition.operator} "${condition.right}"`,
      },
      then: condition.thenReactions.map(draw),
      otherwise: condition.elseReactions.map(draw),
    },
  };
}
