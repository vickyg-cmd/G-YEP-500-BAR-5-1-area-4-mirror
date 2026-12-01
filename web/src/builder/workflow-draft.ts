import { findNodeType, type Catalogue } from '../catalogue/catalogue.ts';

export const TRIGGER_ID = 'trigger';

export type ConditionOperator = 'equals' | 'contains';

export type ReactionList = 'steps' | 'then' | 'else';

export interface DraftNode {
  id: string;
  type: string;
  params: Record<string, string>;
}

export interface DraftCondition {
  left: string;
  operator: ConditionOperator;
  right: string;
  thenReactions: DraftNode[];
  elseReactions: DraftNode[];
}

export interface WorkflowDraft {
  name: string;
  trigger: DraftNode;
  steps: DraftNode[];
  condition: DraftCondition | undefined;
}

export interface WorkflowRequest {
  name: string;
  definition: {
    trigger: DraftNode;
    steps: DraftNode[];
    condition?: {
      left: string;
      operator: ConditionOperator;
      right: string;
      then: DraftNode[];
      else: DraftNode[];
    };
  };
}

export function createEmptyDraft(): WorkflowDraft {
  return {
    name: '',
    trigger: { id: TRIGGER_ID, type: '', params: {} },
    steps: [],
    condition: undefined,
  };
}

export function createEmptyCondition(): DraftCondition {
  return {
    left: '',
    operator: 'equals',
    right: '',
    thenReactions: [],
    elseReactions: [],
  };
}

export function createReaction(draft: WorkflowDraft): DraftNode {
  const usedNumbers = listAllReactions(draft).map((reaction) =>
    Number(reaction.id.replace('reaction_', '')),
  );
  const nextNumber = Math.max(0, ...usedNumbers) + 1;
  return { id: `reaction_${nextNumber}`, type: '', params: {} };
}

export function changeNodeType(
  node: DraftNode,
  nodeTypeId: string,
  catalogue: Catalogue,
): DraftNode {
  const parameters = findNodeType(catalogue, nodeTypeId)?.parameters ?? [];
  const emptyParams = Object.fromEntries(
    parameters.map((parameter) => [parameter.name, '']),
  );
  return { ...node, type: nodeTypeId, params: emptyParams };
}

export function readReactions(
  draft: WorkflowDraft,
  list: ReactionList,
): DraftNode[] {
  if (list === 'steps') {
    return draft.steps;
  }
  if (list === 'then') {
    return draft.condition?.thenReactions ?? [];
  }
  return draft.condition?.elseReactions ?? [];
}

export function replaceReactions(
  draft: WorkflowDraft,
  list: ReactionList,
  reactions: DraftNode[],
): WorkflowDraft {
  if (list === 'steps') {
    return { ...draft, steps: reactions };
  }
  const condition = draft.condition ?? createEmptyCondition();
  const changedBranch =
    list === 'then'
      ? { thenReactions: reactions }
      : { elseReactions: reactions };
  return { ...draft, condition: { ...condition, ...changedBranch } };
}

export function listKeysForReaction(
  draft: WorkflowDraft,
  catalogue: Catalogue,
  list: ReactionList,
  index: number,
): string[] {
  const earlierInList = readReactions(draft, list).slice(0, index);
  const earlierNodes =
    list === 'steps'
      ? [draft.trigger, ...earlierInList]
      : [draft.trigger, ...draft.steps, ...earlierInList];
  return listPublishedKeys(earlierNodes, catalogue);
}

export function listKeysForCondition(
  draft: WorkflowDraft,
  catalogue: Catalogue,
): string[] {
  return listPublishedKeys([draft.trigger, ...draft.steps], catalogue);
}

export function listPublishedKeys(
  nodes: DraftNode[],
  catalogue: Catalogue,
): string[] {
  return nodes.flatMap((node) => {
    const publishedKeys = findNodeType(catalogue, node.type)?.publishes ?? [];
    return publishedKeys.map((key) => `${node.id}.${key}`);
  });
}

export function toPlaceholder(keyPath: string): string {
  return `{{ ${keyPath} }}`;
}

export function splitKeyPath(keyPath: string): { nodeId: string; key: string } {
  const separator = keyPath.indexOf('.');
  return {
    nodeId: keyPath.slice(0, separator),
    key: keyPath.slice(separator + 1),
  };
}

export function insertPlaceholder(text: string, keyPath: string): string {
  const placeholder = toPlaceholder(keyPath);
  if (text === '' || text.endsWith(' ')) {
    return `${text}${placeholder}`;
  }
  return `${text} ${placeholder}`;
}

export function buildNodePath(list: ReactionList, index: number): string {
  if (list === 'steps') {
    return `definition.steps[${index}]`;
  }
  return `definition.condition.${list}[${index}]`;
}

export function toWorkflowRequest(draft: WorkflowDraft): WorkflowRequest {
  const definition: WorkflowRequest['definition'] = {
    trigger: draft.trigger,
    steps: draft.steps,
  };
  if (draft.condition) {
    definition.condition = {
      left: draft.condition.left,
      operator: draft.condition.operator,
      right: draft.condition.right,
      then: draft.condition.thenReactions,
      else: draft.condition.elseReactions,
    };
  }
  return { name: draft.name, definition };
}

function listAllReactions(draft: WorkflowDraft): DraftNode[] {
  return [
    ...draft.steps,
    ...(draft.condition?.thenReactions ?? []),
    ...(draft.condition?.elseReactions ?? []),
  ];
}
