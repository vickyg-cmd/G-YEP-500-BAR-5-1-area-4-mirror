// The interface every Action and REAction follows (#61, ENG-EXT).
// The engine, the workflow validator and about.json only know this interface,
// so a new node type needs no change in any of them.
// The condition is not a node type: it is a field of the workflow, run by the engine.

export interface ParameterDescription {
  /** Shown to the user by both clients, through about.json. */
  description: string;
  required: boolean;
}

export interface ParameterProblem {
  parameter: string;
  message: string;
}

/** What a node may know about the run it is part of. */
export interface NodeContext {
  /** The owner of the workflow, to find their credentials for the service. */
  userId: string;
  now: Date;
  /**
   * A working OAuth2 token of the owner for a service, refreshed if needed.
   * Fails if the owner has not connected it.
   */
  getToken?(serviceId: string): Promise<string>;
}

/** The values a node publishes, one for each key of "publishes". */
export type PublishedValues = Readonly<Record<string, string>>;

/** One event an Action detected. */
export interface Occurrence {
  /**
   * Identifies the event itself: the same event must always give the same id,
   * so the hook scheduler (#62) can skip an event it has already handled.
   */
  id: string;
  /** When it happened, if the service says so. */
  happenedAt?: Date | undefined;
  values: PublishedValues;
}

interface CommonNodeType {
  /** "<service id>.<name>", for example "todoist.create_task". Never renamed once used. */
  id: string;
  description: string;
  parameters: Readonly<Record<string, ParameterDescription>>;
  /** Keys later nodes can read as {{ <node id>.<key> }}. */
  publishes: readonly string[];
  /**
   * Checks what the type alone cannot say, for example "minutes is a number".
   * It receives only the values written as plain text: a value holding
   * {{ ... }} is not known before the run. Missing and empty required
   * parameters are already refused for every node type.
   */
  validateParameters(
    parameters: Readonly<Partial<Record<string, string>>>,
  ): ParameterProblem[];
}

/** An Action: the trigger of a workflow. */
export interface TriggerType extends CommonNodeType {
  kind: 'trigger';
  /**
   * For an Action that lists what exists (the files of a folder) instead of
   * what happened: what was there before the workflow starts no run.
   */
  skipsOlderEvents?: boolean;
  /** Looks for events. Answers an empty list when nothing happened. */
  execute(
    parameters: Readonly<Record<string, string>>,
    context: NodeContext,
  ): Promise<Occurrence[]>;
}

/** A REAction: does something, then publishes what later nodes may need. */
export interface ReactionType extends CommonNodeType {
  kind: 'reaction';
  /**
   * The parameters arrive with their {{ ... }} already replaced, so a node must
   * check them again if a wrong value would matter. Throws an Error whose
   * message says why it failed, without any secret in it.
   */
  execute(
    parameters: Readonly<Record<string, string>>,
    context: NodeContext,
  ): Promise<PublishedValues>;
}

export type NodeType = TriggerType | ReactionType;

/** A service and the Actions and REActions it offers. */
export interface Service {
  /** Lower case, for example "todoist". Every node id of the service starts with it. */
  id: string;
  name: string;
  description: string;
  nodeTypes: readonly NodeType[];
}
