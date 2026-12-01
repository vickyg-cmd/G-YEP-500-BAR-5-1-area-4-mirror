import {
  FolderOpen,
  GitPullRequest,
  ListChecks,
  NotebookPen,
  Puzzle,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import type { Catalogue } from '../catalogue/catalogue.ts';
import type { WorkflowDefinition, WorkflowNode } from './workflow-types.ts';

const SERVICE_ICONS: Record<string, LucideIcon> = {
  timer: Timer,
  todoist: ListChecks,
  github: GitPullRequest,
  dropbox: FolderOpen,
  notion: NotebookPen,
};

export interface NodeLook {
  title: string;
  serviceName?: string;
  Icon: LucideIcon;
}

export function listNodes(definition: WorkflowDefinition | undefined): WorkflowNode[] {
  if (!definition) {
    return [];
  }
  return [
    definition.trigger,
    ...definition.steps,
    ...(definition.condition?.then ?? []),
    ...(definition.condition?.else ?? []),
  ];
}

export function lookOfType(type: string | undefined, catalogue: Catalogue | undefined) {
  const serviceId = type?.split('.')[0] ?? '';
  const service = catalogue?.services.find((candidate) => candidate.id === serviceId);
  const nodeType = service
    ? [...service.actions, ...service.reactions].find((candidate) => candidate.id === type)
    : undefined;
  return {
    Icon: SERVICE_ICONS[serviceId] ?? Puzzle,
    serviceName: service?.name,
    description: nodeType?.description,
  };
}

export function lookOfNode(
  nodeId: string,
  definition: WorkflowDefinition | undefined,
  catalogue: Catalogue | undefined,
): NodeLook {
  const node = listNodes(definition).find((candidate) => candidate.id === nodeId);
  const { Icon, serviceName, description } = lookOfType(node?.type, catalogue);
  return { title: description ?? node?.type ?? nodeId, serviceName, Icon };
}

export function branchOf(
  nodeId: string,
  definition: WorkflowDefinition | undefined,
): 'then' | 'else' | undefined {
  if (definition?.condition?.then.some((node) => node.id === nodeId)) {
    return 'then';
  }
  if (definition?.condition?.else.some((node) => node.id === nodeId)) {
    return 'else';
  }
  return undefined;
}
