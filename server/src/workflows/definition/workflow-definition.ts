// What the server receives when a workflow is saved, and what it needs to know about node types.

/** What the validator needs from the node registry (#61, ENG-EXT) for each node type. */
export interface NodeTypeDescription {
  kind: 'trigger' | 'reaction';
  /** Parameter names the user fills in, and whether each one is required. */
  parameters: Readonly<Record<string, { required: boolean }>>;
  /** Keys this node publishes for later nodes, read as {{ <node id>.<key> }}. */
  publishes: readonly string[];
}

/** Node type id (for example "gmail.new_mail") to its description. A Map, never a plain object. */
export type NodeCatalogue = ReadonlyMap<string, NodeTypeDescription>;

export interface NodeDefinition {
  id: string;
  type: string;
  params: Record<string, string>;
}

export interface ConditionDefinition {
  /** A key path such as "trigger.subject", without braces. */
  left: string;
  operator: 'equals' | 'contains';
  /** A literal value. */
  right: string;
  // An object with a "then" field looks like a Promise only if "then" is a
  // function. Here it is always a list, so the linter's no-thenable rule is
  // turned off for the tests, which write these objects by hand.
  then: NodeDefinition[];
  else: NodeDefinition[];
}

/**
 * The shape follows the subject's limits:
 * - the trigger comes first, then a linear chain of reactions (steps);
 * - at most one condition, after the steps, whose two branches end the workflow;
 * - a branch holds reactions only, so a condition can never be nested.
 * No array has a maximum length: four reactions is not a structural limit.
 */
export interface WorkflowDefinition {
  trigger: NodeDefinition;
  steps: NodeDefinition[];
  condition?: ConditionDefinition;
}

export interface ValidationError {
  /** Where the problem is, for example "steps[1].params.message". */
  path: string;
  message: string;
}

export type ValidationResult =
  | { ok: true; workflow: WorkflowDefinition }
  | { ok: false; errors: ValidationError[] };
