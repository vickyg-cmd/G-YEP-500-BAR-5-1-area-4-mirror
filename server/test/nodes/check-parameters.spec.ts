import { checkParameterValues } from '../../src/nodes/check-parameters.js';
import { NodeRegistry } from '../../src/nodes/node-registry.js';
import { registeredServices } from '../../src/nodes/registered-services.js';

const registry = new NodeRegistry(registeredServices);

function every(minutes: string) {
  return { id: 'trigger', type: 'timer.every_minutes', params: { minutes } };
}

function task(id: string, content: string) {
  return { id, type: 'todoist.create_task', params: { content } };
}

describe('checkParameterValues', () => {
  it('accepts right values, and does not judge a placeholder before the run', () => {
    const workflow = {
      trigger: every('5'),
      steps: [task('first', 'Plan {{ trigger.weekday }}')],
    };

    expect(checkParameterValues(workflow, registry)).toEqual([]);
  });

  it.each(['banana', '0', '1.5', '1441'])(
    'refuses "%s" as minutes',
    (minutes) => {
      const workflow = { trigger: every(minutes), steps: [task('a', 'x')] };

      expect(checkParameterValues(workflow, registry)).toEqual([
        {
          path: 'trigger.params.minutes',
          message: 'must be a whole number from 1 to 1440',
        },
      ]);
    },
  );

  it('refuses an empty required value, in the steps and in both branches', () => {
    const workflow = {
      trigger: every('5'),
      steps: [task('a', '   ')],
      condition: {
        left: 'trigger.weekday',
        operator: 'equals' as const,
        right: 'Monday',
        then: [task('b', '')],
        else: [task('c', '')],
      },
    };

    expect(
      checkParameterValues(workflow, registry).map((problem) => problem.path),
    ).toEqual([
      'steps[0].params.content',
      'condition.then[0].params.content',
      'condition.else[0].params.content',
    ]);
  });
});
