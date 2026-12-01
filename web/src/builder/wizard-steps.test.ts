import { findFirstStepWithError, findStepOfError } from './wizard-steps.ts';

describe('the step of an error of the server', () => {
  it.each([
    ['name', 'trigger'],
    ['definition.trigger.params.minutes', 'trigger'],
    ['definition.steps[0].params.content', 'steps'],
    ['definition.condition.left', 'condition'],
    ['definition.condition.then[0].type', 'condition'],
    ['definition', 'review'],
  ])('puts %s on the %s step', (path, step) => {
    expect(findStepOfError(path)).toBe(step);
  });

  it('opens the earliest step that has an error', () => {
    const fieldErrors = [
      { path: 'definition.condition.left', message: 'unknown value' },
      { path: 'definition.steps[0].type', message: 'unknown type' },
    ];

    expect(findFirstStepWithError(fieldErrors)).toBe('steps');
  });
});
