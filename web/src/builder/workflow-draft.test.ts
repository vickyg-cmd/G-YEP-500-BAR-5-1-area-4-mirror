import type { Catalogue } from '../catalogue/catalogue.ts';
import {
  changeNodeType,
  createEmptyCondition,
  createEmptyDraft,
  createReaction,
  insertPlaceholder,
  listKeysForCondition,
  listKeysForReaction,
  toWorkflowRequest,
  type DraftNode,
  type WorkflowDraft,
} from './workflow-draft.ts';

const CATALOGUE: Catalogue = {
  version: 1,
  services: [
    {
      id: 'timer',
      name: 'Timer',
      description: 'A timer',
      actions: [
        {
          id: 'timer.every_minutes',
          description: 'Every N minutes',
          parameters: [
            { name: 'minutes', description: 'Minutes', required: true },
          ],
          publishes: ['weekday'],
        },
      ],
      reactions: [],
    },
    {
      id: 'todoist',
      name: 'Todoist',
      description: 'A to-do list',
      actions: [],
      reactions: [
        {
          id: 'todoist.create_task',
          description: 'Create a task',
          parameters: [
            { name: 'content', description: 'Text', required: true },
            { name: 'due', description: 'Due date', required: false },
          ],
          publishes: ['task_id'],
        },
      ],
    },
  ],
};

function task(id: string): DraftNode {
  return { id, type: 'todoist.create_task', params: { content: 'A task' } };
}

function mvpDraft(): WorkflowDraft {
  return {
    name: 'Plan my week',
    trigger: {
      id: 'trigger',
      type: 'timer.every_minutes',
      params: { minutes: '5' },
    },
    steps: [task('reaction_1')],
    condition: {
      left: 'trigger.weekday',
      operator: 'equals',
      right: 'Monday',
      thenReactions: [task('reaction_2')],
      elseReactions: [task('reaction_3'), task('reaction_4')],
    },
  };
}

describe('toWorkflowRequest', () => {
  it('turns the form into the body the server expects', () => {
    const request = toWorkflowRequest(mvpDraft());

    expect(request).toEqual({
      name: 'Plan my week',
      definition: {
        trigger: mvpDraft().trigger,
        steps: [task('reaction_1')],
        condition: {
          left: 'trigger.weekday',
          operator: 'equals',
          right: 'Monday',
          then: [task('reaction_2')],
          else: [task('reaction_3'), task('reaction_4')],
        },
      },
    });
  });

  it('sends no condition when the user did not add one', () => {
    const request = toWorkflowRequest({ ...mvpDraft(), condition: undefined });

    expect(request.definition).not.toHaveProperty('condition');
  });
});

describe('createReaction', () => {
  it('gives a new id that no other REAction uses', () => {
    const draft = mvpDraft();

    expect(createReaction(draft).id).toBe('reaction_5');
  });

  it('starts at reaction_1 in an empty workflow', () => {
    expect(createReaction(createEmptyDraft()).id).toBe('reaction_1');
  });

  it('does not reuse the id of a removed REAction', () => {
    const draft = { ...mvpDraft(), condition: createEmptyCondition() };

    expect(createReaction(draft).id).toBe('reaction_2');
  });
});

describe('changeNodeType', () => {
  it('gives the node an empty value for each parameter of its new type', () => {
    const node = changeNodeType(
      { id: 'reaction_1', type: '', params: {} },
      'todoist.create_task',
      CATALOGUE,
    );

    expect(node.params).toEqual({ content: '', due: '' });
  });
});

describe('the values a node can use', () => {
  it('lets a step use the trigger and the steps before it', () => {
    const keys = listKeysForReaction(
      { ...mvpDraft(), steps: [task('reaction_1'), task('reaction_5')] },
      CATALOGUE,
      'steps',
      1,
    );

    expect(keys).toEqual(['trigger.weekday', 'reaction_1.task_id']);
  });

  it('lets a branch use the steps and the REActions before it in that branch only', () => {
    const keys = listKeysForReaction(mvpDraft(), CATALOGUE, 'else', 1);

    expect(keys).toEqual([
      'trigger.weekday',
      'reaction_1.task_id',
      'reaction_3.task_id',
    ]);
  });

  it('lets the condition test the trigger and the steps', () => {
    const keys = listKeysForCondition(mvpDraft(), CATALOGUE);

    expect(keys).toEqual(['trigger.weekday', 'reaction_1.task_id']);
  });
});

describe('insertPlaceholder', () => {
  it('writes the value alone in an empty field', () => {
    expect(insertPlaceholder('', 'trigger.weekday')).toBe('{{ trigger.weekday }}');
  });

  it('adds the value after the text, with one space between them', () => {
    expect(insertPlaceholder('Plan', 'trigger.weekday')).toBe(
      'Plan {{ trigger.weekday }}',
    );
    expect(insertPlaceholder('Plan ', 'trigger.weekday')).toBe(
      'Plan {{ trigger.weekday }}',
    );
  });
});
