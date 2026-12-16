// The workflow API's answers, as the server's OpenAPI description gives them
// (/docs on the server). Dates arrive as ISO strings.

export interface WorkflowSummary {
  id: string;
  name: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DefinitionNode {
  id: string;
  type: string;
  params: Record<string, string>;
}

export interface WorkflowDefinition {
  trigger: DefinitionNode;
  steps: DefinitionNode[];
  condition?: {
    left: string;
    operator: 'equals' | 'contains';
    right: string;
    then: DefinitionNode[];
    else: DefinitionNode[];
  };
}

/** GET /workflows/:id also sends the definition. */
export interface Workflow extends WorkflowSummary {
  definition?: WorkflowDefinition;
}

export interface RunNode {
  nodeId: string;
  input: Record<string, string>;
  output: Record<string, string>;
  error?: string;
}

export interface Run {
  id: string;
  workflowId: string;
  startedAt: string;
  finishedAt?: string;
  outcome: 'running' | 'succeeded' | 'failed';
  nodes: RunNode[];
  condition?: { result?: boolean; error?: string };
}
