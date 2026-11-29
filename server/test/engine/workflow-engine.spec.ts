import { WorkflowEngine } from '../../src/engine/workflow-engine.js';
import { NodeRegistry } from '../../src/nodes/node-registry.js';
import type {
  NodeContext,
  PublishedValues,
  ReactionType,
  Service,
} from '../../src/nodes/node-type.js';
import { validateWorkflow } from '../../src/workflows/definition/validate-workflow.js';
import type { WorkflowDefinition } from '../../src/workflows/definition/workflow-definition.js';

// The workflows are built in memory and the nodes are fakes, so these tests
// need no database and no third party.

const context: NodeContext = { userId: 'user-1', now: new Date() };

/** Every call a fake node received, in order. */
let calls: { type: string; input: Record<string, string> }[];
let tasksCreated: number;

function fakeReaction(
  id: string,
  publishes: string[],
  answer: () => PublishedValues,
): ReactionType {
  return {
    id,
    kind: 'reaction',
    description: 'A fake',
    parameters: { text: { description: 'Any text', required: true } },
    publishes,
    validateParameters: () => [],
    execute: async (input) => {
      calls.push({ type: id, input: { ...input } });
      return answer();
    },
  };
}

const fakeServices: Service[] = [
  {
    id: 'timer',
    name: 'Timer',
    description: 'A fake',
    nodeTypes: [
      {
        id: 'timer.daily',
        kind: 'trigger',
        description: 'A fake',
        parameters: {},
        publishes: ['weekday'],
        validateParameters: () => [],
        execute: () => Promise.resolve([]),
      },
    ],
  },
  {
    id: 'todo',
    name: 'Todo',
    description: 'A fake',
    nodeTypes: [
      fakeReaction('todo.create_task', ['task_id'], () => ({
        task_id: `task-${++tasksCreated}`,
        secret: 'not declared',
      })),
      fakeReaction('todo.add_comment', ['comment_id'], () => ({
        comment_id: 'comment-1',
      })),
      fakeReaction('todo.publishes_nothing', ['task_id'], () => ({})),
      fakeReaction('todo.fail', [], () => {
        throw new Error('Todoist answered 503');
      }),
    ],
  },
];

const registry = new NodeRegistry(fakeServices);
const engine = new WorkflowEngine(registry);

beforeEach(() => {
  calls = [];
  tasksCreated = 0;
});

function node(id: string, type: string, text: string) {
  return { id, type: `todo.${type}`, params: { text } };
}

const trigger = { id: 'trigger', type: 'timer.daily', params: {} };

/** The MVP workflow: on Monday, plan the week and comment on it, else plan the day. */
const mvpWorkflow: WorkflowDefinition = {
  trigger,
  steps: [],
  condition: {
    left: 'trigger.weekday',
    operator: 'equals',
    right: 'Monday',
    then: [
      node('plan_week', 'create_task', 'Plan the week'),
      node('add_note', 'add_comment', 'About {{ plan_week.task_id }}'),
    ],
    else: [node('plan_day', 'create_task', 'Plan {{ trigger.weekday }}')],
  },
};

describe('the MVP workflow', () => {
  it('is a workflow the server accepts', () => {
    expect(validateWorkflow(mvpWorkflow, registry.catalogue).ok).toBe(true);
  });

  it('runs the "then" branch on Monday, passing a value between two nodes', async () => {
    const result = await engine.run(
      mvpWorkflow,
      { weekday: 'Monday' },
      context,
    );

    // The milestone demo: what each node received and produced.
    console.log(JSON.stringify(result, null, 2));

    expect(result).toEqual({
      outcome: 'succeeded',
      condition: { result: true },
      nodes: [
        { nodeId: 'trigger', input: {}, output: { weekday: 'Monday' } },
        {
          nodeId: 'plan_week',
          input: { text: 'Plan the week' },
          output: { task_id: 'task-1' },
        },
        {
          nodeId: 'add_note',
          input: { text: 'About task-1' },
          output: { comment_id: 'comment-1' },
        },
      ],
    });
  });

  it('runs only the "else" branch on another day', async () => {
    const result = await engine.run(
      mvpWorkflow,
      { weekday: 'Tuesday' },
      context,
    );

    expect(result.outcome).toBe('succeeded');
    expect(result.condition).toEqual({ result: false });
    expect(calls).toEqual([
      { type: 'todo.create_task', input: { text: 'Plan Tuesday' } },
    ]);
  });
});

describe('the order and the condition', () => {
  it('runs the steps in order, before the condition', async () => {
    await engine.run(
      {
        ...mvpWorkflow,
        steps: [
          node('one', 'create_task', 'first'),
          node('two', 'create_task', 'second'),
        ],
      },
      { weekday: 'Tuesday' },
      context,
    );

    expect(calls.map((call) => call.input.text)).toEqual([
      'first',
      'second',
      'Plan Tuesday',
    ]);
  });

  it.each([
    ['equals', 'Monday', true],
    ['equals', 'monday', false],
    ['equals', 'Mon', false],
    ['contains', 'Mon', true],
    ['contains', 'Tue', false],
  ] as const)('"Monday" %s "%s" is %s', async (operator, right, expected) => {
    const result = await engine.run(
      {
        ...mvpWorkflow,
        condition: { ...mvpWorkflow.condition!, operator, right },
      },
      { weekday: 'Monday' },
      context,
    );

    expect(result.condition).toEqual({ result: expected });
  });

  it('succeeds when the branch that runs is empty', async () => {
    const result = await engine.run(
      { ...mvpWorkflow, condition: { ...mvpWorkflow.condition!, else: [] } },
      { weekday: 'Tuesday' },
      context,
    );

    expect(result.outcome).toBe('succeeded');
    expect(calls).toEqual([]);
  });
});

describe('substitution', () => {
  it('inserts a value as plain text, once, and evaluates nothing', async () => {
    const hostile = '{{ trigger.weekday }} ${process.exit(1)} $& <script>';

    await engine.run(
      { trigger, steps: [node('a', 'create_task', '{{ trigger.weekday }}')] },
      { weekday: hostile },
      context,
    );

    expect(calls[0]!.input.text).toBe(hostile);
  });
});

describe('a failure', () => {
  it('stops the run at the failing node and records why', async () => {
    const result = await engine.run(
      {
        trigger,
        steps: [
          node('a', 'create_task', 'before'),
          node('b', 'fail', 'broken'),
          node('c', 'create_task', 'never'),
        ],
        condition: mvpWorkflow.condition,
      },
      { weekday: 'Monday' },
      context,
    );

    expect(result.outcome).toBe('failed');
    expect(result.condition).toBeUndefined();
    expect(result.nodes.map((record) => record.nodeId)).toEqual([
      'trigger',
      'a',
      'b',
    ]);
    expect(result.nodes.at(-1)).toEqual({
      nodeId: 'b',
      input: { text: 'broken' },
      output: {},
      error: 'Todoist answered 503',
    });
  });

  it('fails a node whose type is not registered anymore', async () => {
    const result = await engine.run(
      { trigger, steps: [node('a', 'removed', 'x')] },
      {},
      context,
    );

    expect(result.outcome).toBe('failed');
    expect(result.nodes.at(-1)!.error).toBe(
      '"todo.removed" is not a registered REAction',
    );
  });
});

describe('a missing value', () => {
  it('does not run the node that needs it, and names it', async () => {
    const result = await engine.run(
      {
        trigger,
        steps: [
          node('a', 'publishes_nothing', 'x'),
          node('b', 'create_task', 'Task {{ a.task_id }}'),
        ],
      },
      { weekday: 'Monday' },
      context,
    );

    expect(result.outcome).toBe('failed');
    expect(calls.map((call) => call.type)).toEqual(['todo.publishes_nothing']);
    expect(result.nodes.at(-1)).toEqual({
      nodeId: 'b',
      input: { text: 'Task {{ a.task_id }}' },
      output: {},
      error: 'Missing value: a.task_id',
    });
  });

  it('runs no branch when the condition cannot be read', async () => {
    const result = await engine.run(mvpWorkflow, {}, context);

    expect(result.outcome).toBe('failed');
    expect(result.condition).toEqual({
      error: 'Missing value: trigger.weekday',
    });
    expect(calls).toEqual([]);
  });
});
