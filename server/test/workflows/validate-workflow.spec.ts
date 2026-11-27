// One test per rule of the subject and of issue #63, each with a valid and an invalid case.

import { validateWorkflow } from '../../src/workflows/definition/validate-workflow.js';
import { catalogue, demoWorkflow, send, store, trigger } from './fixtures.js';

function errorsOf(input: unknown) {
  const result = validateWorkflow(input, catalogue);
  return result.ok ? [] : result.errors;
}

function expectValid(input: unknown) {
  expect(errorsOf(input)).toEqual([]);
}

function expectError(input: unknown, path: string, message: string) {
  expect(errorsOf(input)).toContainEqual({
    path,
    message: expect.stringContaining(message),
  });
}

describe('valid workflows', () => {
  it('an AREA: one trigger and one reaction', () => {
    expectValid({ trigger, steps: [send('a')] });
  });

  it('the demo workflow: two steps and a condition with one reaction per branch', () => {
    expectValid(demoWorkflow());
  });

  it('four reactions in a chain, each reading the one before', () => {
    expectValid({
      trigger,
      steps: [
        store('one', '{{ trigger.subject }}'),
        send('two', '{{ one.link }}'),
        send('three', '{{ two.message_id }}'),
        store('four', '{{ three.message_id }}'),
      ],
    });
  });

  it('no structural maximum: 200 reactions', () => {
    const steps = Array.from({ length: 200 }, (_, i) => send(`node_${i}`));
    expectValid({ trigger, steps });
  });

  it('only a condition, no main steps', () => {
    expectValid({
      trigger,
      steps: [],
      condition: { ...demoWorkflow().condition, then: [send('a')], else: [] },
    });
  });

  it('one empty branch: the condition works as a filter', () => {
    expectValid({
      ...demoWorkflow(),
      condition: { ...demoWorkflow().condition, else: [] },
    });
  });

  it('a later node in a branch reads an earlier node of the same branch', () => {
    const workflow = demoWorkflow();
    workflow.condition.then.push(
      send('follow_up', '{{ to_accounting.message_id }}'),
    );
    expectValid(workflow);
  });

  it('a placeholder without spaces', () => {
    expectValid({ trigger, steps: [send('a', '{{trigger.subject}}')] });
  });

  it('a node with an optional parameter left out', () => {
    expectValid({ trigger, steps: [store('a')] });
  });
});

describe('shape', () => {
  it.each([
    ['null', null],
    ['an array', []],
    ['a string', 'workflow'],
    ['a number', 4],
  ])('refuses %s instead of an object', (_label, input) =>
    expectError(input, '', 'must be a JSON object'),
  );

  it('refuses a missing trigger', () => {
    expectError({ steps: [send('a')] }, 'trigger', 'needs a trigger');
  });

  it('refuses a missing steps list', () => {
    expectError({ trigger }, 'steps', 'needs a steps list');
  });

  it('refuses an unknown field at the top, in a node and in the condition', () => {
    const workflow = { ...demoWorkflow(), extra: 1 };
    (workflow.steps[0] as Record<string, unknown>).script = 'x';
    (workflow.condition as Record<string, unknown>).nested = true;
    const errors = errorsOf(workflow);
    expect(errors).toContainEqual({ path: 'extra', message: 'unknown field' });
    expect(errors).toContainEqual({
      path: 'steps[0].script',
      message: 'unknown field',
    });
    expect(errors).toContainEqual({
      path: 'condition.nested',
      message: 'unknown field',
    });
  });

  it('refuses a "__proto__" field sent in the JSON body', () => {
    const input = JSON.parse(
      '{"trigger": {"id": "trigger", "type": "gmail.new_mail", "params": {}}, "steps": [], "__proto__": {"x": 1}}',
    );
    expectError(input, '__proto__', 'unknown field');
  });

  it('refuses a node that is not an object', () => {
    expectError(
      { trigger, steps: ['discord.send'] },
      'steps[0]',
      'must be a JSON object',
    );
  });

  it('refuses a node without id, type or params', () => {
    const errors = errorsOf({ trigger, steps: [{}] });
    expect(errors).toContainEqual({
      path: 'steps[0].id',
      message: 'a node needs an id',
    });
    expect(errors).toContainEqual({
      path: 'steps[0].type',
      message: 'a node needs a type',
    });
    expect(errors).toContainEqual({
      path: 'steps[0].params',
      message: expect.stringContaining('params must be'),
    });
  });
});

describe('at least one reaction', () => {
  it('refuses a trigger alone', () => {
    expectError({ trigger, steps: [] }, 'steps', 'at least one reaction');
  });
});

describe('the trigger', () => {
  it('refuses a trigger whose id is not "trigger"', () => {
    expectError(
      { trigger: { ...trigger, id: 'start' }, steps: [send('a')] },
      'trigger.id',
      'always "trigger"',
    );
  });

  it('refuses a reaction type used as the trigger', () => {
    expectError(
      { trigger: { ...send('x'), id: 'trigger' }, steps: [send('a')] },
      'trigger.type',
      'is a reaction, a trigger is expected',
    );
  });

  it('refuses a condition used as the trigger', () => {
    expectError(
      { trigger: demoWorkflow().condition, steps: [send('a')] },
      'trigger',
      'cannot be a condition',
    );
  });

  it('refuses a trigger type used as a reaction', () => {
    expectError(
      { trigger, steps: [{ ...trigger, id: 'second' }] },
      'steps[0].type',
      'is a trigger, a reaction is expected',
    );
  });
});

describe('node ids and types', () => {
  it('refuses an unknown node type', () => {
    expectError(
      { trigger, steps: [{ ...send('a'), type: 'slack.post' }] },
      'steps[0].type',
      'unknown node type "slack.post"',
    );
  });

  it('refuses two nodes with the same id, also across branches', () => {
    const workflow = demoWorkflow();
    workflow.condition.else[0]!.id = 'to_accounting';
    expectError(workflow, 'condition.else[0].id', 'already used');
  });

  it.each(['trigger', 'Announce', '2nd', 'with-dash', 'a'.repeat(33), ''])(
    'refuses the reaction id "%s"',
    (id) => {
      expectError({ trigger, steps: [send(id)] }, 'steps[0].id', 'invalid id');
    },
  );
});

describe('parameters', () => {
  it('refuses an unknown parameter', () => {
    const node = {
      ...send('a'),
      params: { channel: 'c', message: 'm', webhook: 'http://internal' },
    };
    expectError(
      { trigger, steps: [node] },
      'steps[0].params.webhook',
      'unknown parameter',
    );
  });

  it('refuses a missing required parameter', () => {
    const node = { ...send('a'), params: { channel: 'c' } };
    expectError(
      { trigger, steps: [node] },
      'steps[0].params.message',
      'required parameter is missing',
    );
  });

  it('refuses a parameter that is not a string', () => {
    const node = {
      ...send('a'),
      params: { channel: 'c', message: { code: 'x' } },
    };
    expectError(
      { trigger, steps: [node] },
      'steps[0].params.message',
      'must be a string',
    );
  });
});

describe('one condition, not nested, branches end the workflow', () => {
  it('refuses two conditions', () => {
    const { condition } = demoWorkflow();
    expectError(
      { ...demoWorkflow(), condition: [condition, condition] },
      'condition',
      'at most one condition',
    );
  });

  it('refuses a condition nested inside a branch', () => {
    const workflow = demoWorkflow();
    (workflow.condition.then as unknown[]).push(demoWorkflow().condition);
    expectError(workflow, 'condition.then[1]', 'conditions are not nested');
  });

  it('refuses a condition written among the steps', () => {
    const workflow = demoWorkflow();
    (workflow.steps as unknown[]).push(demoWorkflow().condition);
    expectError(
      workflow,
      'steps[2]',
      'written in "condition", after the steps',
    );
  });

  it('refuses a condition that is not an object', () => {
    expectError(
      { ...demoWorkflow(), condition: 'subject contains invoice' },
      'condition',
      'must be a JSON object',
    );
  });

  it('refuses a branch that is not a list', () => {
    expectError(
      {
        ...demoWorkflow(),
        condition: { ...demoWorkflow().condition, then: send('a') },
      },
      'condition.then',
      'list of reactions',
    );
  });

  it('refuses two empty branches', () => {
    expectError(
      {
        ...demoWorkflow(),
        condition: { ...demoWorkflow().condition, then: [], else: [] },
      },
      'condition',
      'at least one branch',
    );
  });
});

describe('the condition itself', () => {
  const withCondition = (changes: Record<string, unknown>) => ({
    ...demoWorkflow(),
    condition: { ...demoWorkflow().condition, ...changes },
  });

  it.each([
    'subject',
    'trigger.subject.length',
    "trigger['subject']",
    '{{ trigger.subject }}x',
    '',
  ])('refuses "%s" as the left side', (left) =>
    expectError(withCondition({ left }), 'condition.left', 'key path'),
  );

  it('accepts a left side that reads a main step', () => {
    expectValid(withCondition({ left: 'save_mail.link' }));
  });

  it('refuses a left side that reads a node of a branch', () => {
    expectError(
      withCondition({ left: 'to_me.message_id' }),
      'condition.left',
      'does not run before',
    );
  });

  it.each(['matches', '==', 'EQUALS', ''])(
    'refuses the operator "%s"',
    (operator) => {
      expectError(
        withCondition({ operator }),
        'condition.operator',
        'one of: equals, contains',
      );
    },
  );

  it('refuses a right side that is not a string', () => {
    expectError(withCondition({ right: 42 }), 'condition.right', 'text value');
  });

  it('refuses a placeholder on the right side', () => {
    expectError(
      withCondition({ right: '{{ trigger.sender }}' }),
      'condition.right',
      'literal value',
    );
  });
});

describe('key paths: every {{ node.key }} points to a key declared by an earlier node', () => {
  const withMessage = (message: string) => ({
    trigger,
    steps: [store('save'), send('a', message)],
  });

  it('refuses an unknown node', () => {
    expectError(
      withMessage('{{ ghost.subject }}'),
      'steps[1].params.message',
      'unknown node "ghost"',
    );
  });

  it('refuses a key the node does not publish, and lists what it publishes', () => {
    expectError(
      withMessage('{{ trigger.attachment }}'),
      'steps[1].params.message',
      'does not publish "attachment" (it publishes: subject, sender, body)',
    );
  });

  it('says so when the node publishes nothing', () => {
    const workflow = {
      trigger,
      steps: [
        { id: 'log', type: 'log.write', params: { line: 'x' } },
        send('a', '{{ log.line }}'),
      ],
    };
    expectError(
      workflow,
      'steps[1].params.message',
      'does not publish "line" (it publishes: nothing)',
    );
  });

  it('refuses a node that runs later', () => {
    const workflow = {
      trigger,
      steps: [send('first', '{{ second.message_id }}'), send('second')],
    };
    expectError(workflow, 'steps[0].params.message', 'does not run before');
  });

  it('refuses a node reading itself', () => {
    expectError(
      { trigger, steps: [send('self', '{{ self.message_id }}')] },
      'steps[0].params.message',
      'does not run before',
    );
  });

  it('refuses the trigger reading anything', () => {
    const workflow = {
      trigger: { ...trigger, params: { label: '{{ trigger.subject }}' } },
      steps: [send('a')],
    };
    expectError(workflow, 'trigger.params.label', 'does not run before');
  });

  it('refuses a node of the other branch', () => {
    const workflow = demoWorkflow();
    workflow.condition.else[0]!.params.message =
      '{{ to_accounting.message_id }}';
    expectError(
      workflow,
      'condition.else[0].params.message',
      'does not run before',
    );
  });

  it('refuses a malformed placeholder', () => {
    expectError(
      withMessage('{{ trigger }}'),
      'steps[1].params.message',
      'invalid placeholder {{ trigger }}',
    );
  });

  it('refuses unclosed and nested braces', () => {
    expectError(
      withMessage('{{ trigger.subject'),
      'steps[1].params.message',
      'unclosed or nested braces',
    );
    expectError(
      withMessage('{{ {{ trigger.subject }} }}'),
      'steps[1].params.message',
      'unclosed or nested braces',
    );
  });

  it('accepts a reference to a node whose own params are wrong, but reports those params', () => {
    const workflow = {
      trigger,
      steps: [
        { ...send('a'), params: { channel: 'c' } },
        send('b', '{{ a.message_id }}'),
      ],
    };
    expect(errorsOf(workflow)).toEqual([
      {
        path: 'steps[0].params.message',
        message: 'required parameter is missing',
      },
    ]);
  });
});

describe('error report', () => {
  it('reports every problem at once, each with its path', () => {
    const workflow = {
      trigger: { ...trigger, id: 'start' },
      steps: [{ ...send('a', '{{ ghost.x }}'), type: 'slack.post' }],
      condition: { ...demoWorkflow().condition, operator: 'matches' },
    };
    const paths = errorsOf(workflow).map((error) => error.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        'trigger.id',
        'steps[0].type',
        'steps[0].params.message',
        'condition.operator',
      ]),
    );
  });

  it('returns the workflow unchanged when it is valid', () => {
    const workflow = demoWorkflow();
    expect(validateWorkflow(workflow, catalogue)).toEqual({
      ok: true,
      workflow,
    });
  });
});

describe('gaps found by mutation testing', () => {
  it.each([
    ['a Map', new Map([['id', 'a']])],
    ['a Date', new Date()],
    [
      'an instance of a class',
      new (class Node {
        id = 'a';
        type = 'discord.send';
        params = {};
      })(),
    ],
  ])(
    'refuses %s as a node: only plain JSON objects are accepted',
    (_label, node) => {
      expectError(
        { trigger, steps: [node] },
        'steps[0]',
        'must be a JSON object',
      );
    },
  );

  it('accepts a node object without prototype', () => {
    const node = Object.assign(Object.create(null), send('a'));
    expectValid({ trigger, steps: [node] });
  });

  it.each(['left', 'operator', 'right', 'then', 'else'])(
    'a branch node carrying only the condition field "%s" is refused as a nested condition',
    (field) => {
      const workflow = demoWorkflow();
      (workflow.condition.then as unknown[]).push({ [field]: [] });
      expectError(workflow, 'condition.then[1]', 'conditions are not nested');
    },
  );

  it('the error quotes the placeholder as the user wrote it', () => {
    const [error] = errorsOf({
      trigger,
      steps: [send('a', '{{ghost.subject}}')],
    });
    expect(error?.message).toBe(
      '{{ ghost.subject }} refers to an unknown node "ghost"',
    );
  });

  it.each(['{{ only opening', 'only closing }}'])(
    'refuses "%s" on the right side of the condition',
    (right) => {
      expectError(
        {
          ...demoWorkflow(),
          condition: { ...demoWorkflow().condition, right },
        },
        'condition.right',
        'literal value',
      );
    },
  );
});
