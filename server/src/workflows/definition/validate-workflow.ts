// Save-time validation of a workflow (issue #63). A pure function: no NestJS, no database.
// It receives the raw JSON body, so it trusts nothing, and returns every problem with its path.

import { parseKeyPath, parseText, type KeyPath } from './key-path.js';
import type {
  NodeCatalogue,
  ValidationError,
  ValidationResult,
  WorkflowDefinition,
} from './workflow-definition.js';

const TRIGGER_ID = 'trigger';
const NODE_ID = /^[a-z][a-z0-9_]{0,31}$/;
const OPERATORS: readonly string[] = ['equals', 'contains'];

/** Node id -> keys it publishes, for the nodes that run before the current one. */
type Scope = Map<string, ReadonlySet<string>>;
type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function looksLikeCondition(value: unknown): boolean {
  return (
    isObject(value) &&
    ['left', 'operator', 'right', 'then', 'else'].some((field) =>
      Object.hasOwn(value, field),
    )
  );
}

function join(path: string, field: string): string {
  return path === '' ? field : `${path}.${field}`;
}

/** Every node id written anywhere, to tell "unknown node" from "node that does not run before this one". */
function collectIds(input: JsonObject): Set<string> {
  const ids = new Set<string>();
  const add = (node: unknown) => {
    if (isObject(node) && typeof node.id === 'string') ids.add(node.id);
  };
  add(input.trigger);
  const lists = [input.steps];
  if (isObject(input.condition))
    lists.push(input.condition.then, input.condition.else);
  for (const list of lists) if (Array.isArray(list)) list.forEach(add);
  return ids;
}

export function validateWorkflow(
  input: unknown,
  catalogue: NodeCatalogue,
): ValidationResult {
  const errors: ValidationError[] = [];
  const fail = (path: string, message: string) =>
    errors.push({ path, message });

  if (!isObject(input)) {
    return {
      ok: false,
      errors: [{ path: '', message: 'a workflow must be a JSON object' }],
    };
  }

  const allIds = collectIds(input);
  const usedIds = new Set<string>();

  function checkFields(
    value: JsonObject,
    allowed: readonly string[],
    path: string,
  ) {
    for (const field of Object.keys(value)) {
      if (!allowed.includes(field)) fail(join(path, field), 'unknown field');
    }
  }

  function checkReference(reference: KeyPath, path: string, scope: Scope) {
    const written = `{{ ${reference.node}.${reference.key} }}`;
    const published = scope.get(reference.node);
    if (!published) {
      fail(
        path,
        allIds.has(reference.node)
          ? `${written} refers to node "${reference.node}", which does not run before this one`
          : `${written} refers to an unknown node "${reference.node}"`,
      );
    } else if (!published.has(reference.key)) {
      const list = [...published].join(', ') || 'nothing';
      fail(
        path,
        `${written}: node "${reference.node}" does not publish "${reference.key}" (it publishes: ${list})`,
      );
    }
  }

  function checkText(text: string, path: string, scope: Scope) {
    const { paths, malformed } = parseText(text);
    for (const raw of malformed)
      fail(path, `invalid placeholder ${raw}: write {{ <node id>.<key> }}`);
    for (const reference of paths) checkReference(reference, path, scope);
  }

  /** Checks one node and, if it is valid enough to be referenced, returns its id and published keys. */
  function checkNode(
    value: unknown,
    path: string,
    expectedKind: 'trigger' | 'reaction',
    scope: Scope,
    conditionMessage: string,
  ): [string, ReadonlySet<string>] | undefined {
    if (looksLikeCondition(value)) {
      fail(path, conditionMessage);
      return undefined;
    }
    if (!isObject(value)) {
      fail(path, 'a node must be a JSON object with id, type and params');
      return undefined;
    }
    checkFields(value, ['id', 'type', 'params'], path);

    let id: string | undefined;
    if (typeof value.id !== 'string') {
      fail(join(path, 'id'), 'a node needs an id');
    } else if (expectedKind === 'trigger' && value.id !== TRIGGER_ID) {
      fail(join(path, 'id'), `the trigger's id is always "${TRIGGER_ID}"`);
    } else if (
      expectedKind === 'reaction' &&
      (value.id === TRIGGER_ID || !NODE_ID.test(value.id))
    ) {
      fail(
        join(path, 'id'),
        `invalid id "${value.id}": lowercase letters, digits and _, starting with a letter, at most 32, and not "${TRIGGER_ID}"`,
      );
    } else if (usedIds.has(value.id)) {
      fail(
        join(path, 'id'),
        `the id "${value.id}" is already used by another node`,
      );
    } else {
      id = value.id;
      usedIds.add(id);
    }

    const description =
      typeof value.type === 'string' ? catalogue.get(value.type) : undefined;
    if (typeof value.type !== 'string') {
      fail(join(path, 'type'), 'a node needs a type');
    } else if (!description) {
      fail(join(path, 'type'), `unknown node type "${value.type}"`);
    } else if (description.kind !== expectedKind) {
      fail(
        join(path, 'type'),
        `"${value.type}" is a ${description.kind}, a ${expectedKind} is expected here`,
      );
    }

    if (!isObject(value.params)) {
      fail(
        join(path, 'params'),
        'params must be a JSON object (it may be empty)',
      );
    } else {
      const params = value.params;
      for (const [name, text] of Object.entries(params)) {
        const paramPath = join(join(path, 'params'), name);
        if (description && !Object.hasOwn(description.parameters, name)) {
          fail(paramPath, `unknown parameter for "${String(value.type)}"`);
        } else if (typeof text !== 'string') {
          fail(paramPath, 'a parameter value must be a string');
        } else {
          checkText(text, paramPath, scope);
        }
      }
      if (description) {
        for (const [name, rule] of Object.entries(description.parameters)) {
          if (rule.required && !Object.hasOwn(params, name)) {
            fail(
              join(join(path, 'params'), name),
              'required parameter is missing',
            );
          }
        }
      }
    }

    return id !== undefined && description?.kind === expectedKind
      ? [id, new Set(description.publishes)]
      : undefined;
  }

  function checkChain(
    list: unknown[],
    path: string,
    scope: Scope,
    conditionMessage: string,
  ) {
    list.forEach((node, index) => {
      const result = checkNode(
        node,
        `${path}[${index}]`,
        'reaction',
        scope,
        conditionMessage,
      );
      if (result) scope.set(...result);
    });
  }

  checkFields(input, ['trigger', 'steps', 'condition'], '');

  // 1. The trigger: first node, sees nothing before it.
  const scope: Scope = new Map();
  if (!Object.hasOwn(input, 'trigger')) {
    fail('trigger', 'a workflow needs a trigger');
  } else {
    const trigger = checkNode(
      input.trigger,
      'trigger',
      'trigger',
      new Map(),
      'the trigger cannot be a condition',
    );
    if (trigger) scope.set(...trigger);
  }

  // 2. The main chain: each reaction sees the trigger and the reactions before it.
  let reactions = 0;
  if (!Array.isArray(input.steps)) {
    fail(
      'steps',
      'a workflow needs a steps list (it may be empty when the condition has reactions)',
    );
  } else {
    reactions += input.steps.length;
    checkChain(
      input.steps,
      'steps',
      scope,
      'a condition is written in "condition", after the steps, not as a step',
    );
  }

  // 3. The optional condition, after the main chain. Each branch sees the main chain, never the other branch.
  if (Object.hasOwn(input, 'condition')) {
    const condition = input.condition;
    if (Array.isArray(condition)) {
      fail('condition', 'a workflow has at most one condition');
    } else if (!isObject(condition)) {
      fail('condition', 'the condition must be a JSON object, or be left out');
    } else {
      checkFields(
        condition,
        ['left', 'operator', 'right', 'then', 'else'],
        'condition',
      );

      const left =
        typeof condition.left === 'string'
          ? parseKeyPath(condition.left)
          : undefined;
      if (!left)
        fail(
          'condition.left',
          'the condition reads a key path such as "trigger.subject"',
        );
      else checkReference(left, 'condition.left', scope);

      if (
        typeof condition.operator !== 'string' ||
        !OPERATORS.includes(condition.operator)
      ) {
        fail(
          'condition.operator',
          `the operator is one of: ${OPERATORS.join(', ')}`,
        );
      }
      if (typeof condition.right !== 'string') {
        fail('condition.right', 'the condition compares with a text value');
      } else if (
        condition.right.includes('{{') ||
        condition.right.includes('}}')
      ) {
        fail(
          'condition.right',
          'the condition compares with a literal value, without placeholders',
        );
      }

      let emptyBranches = 0;
      for (const branch of ['then', 'else'] as const) {
        const list = condition[branch];
        if (!Array.isArray(list)) {
          fail(
            `condition.${branch}`,
            'a branch is a list of reactions (it may be empty)',
          );
          continue;
        }
        if (list.length === 0) emptyBranches++;
        reactions += list.length;
        checkChain(
          list,
          `condition.${branch}`,
          new Map(scope),
          'conditions are not nested: a branch only holds reactions',
        );
      }
      if (emptyBranches === 2) {
        fail(
          'condition',
          'at least one branch needs a reaction, otherwise the condition does nothing',
        );
      }
    }
  }

  if (reactions === 0) fail('steps', 'a workflow needs at least one reaction');

  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, workflow: input as unknown as WorkflowDefinition };
}
