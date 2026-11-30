// What a run record looks like to the workflow API. The records themselves are
// written by the engine and stored by #67 (run records), which can add fields.
export interface RunNode {
  nodeId: string;
  input: Record<string, string>;
  output: Record<string, string>;
  /** Why this node failed. Only the last node of a failed run can have it. */
  error?: string;
}

export interface RunCondition {
  /** Which branch ran: true is "then". Missing when the condition failed. */
  result?: boolean;
  error?: string;
}

export interface Run {
  id: string;
  workflowId: string;
  startedAt: Date;
  finishedAt: Date | undefined;
  outcome: 'running' | 'succeeded' | 'failed';
  nodes: RunNode[];
  /** Only for a run that reached the condition. */
  condition?: RunCondition;
}

export interface RunsRepository {
  saveRun(run: Run): Promise<void>;
  /** Most recent first. */
  listRunsOfWorkflow(workflowId: string): Promise<Run[]>;
}

export const RUNS_REPOSITORY = Symbol('RunsRepository');
