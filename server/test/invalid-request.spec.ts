import { ValidationError } from 'class-validator';
import { describeValidationErrors } from '../src/errors/invalid-request.js';

function validationError(
  property: string,
  constraints: Record<string, string> | undefined,
  children: ValidationError[] = [],
): ValidationError {
  return Object.assign(new ValidationError(), {
    property,
    constraints,
    children,
  });
}

describe('describeValidationErrors', () => {
  it('gives the full path of a nested field', () => {
    const errors = [
      validationError('definition', undefined, [
        validationError('trigger', {
          isDefined: 'trigger should not be empty',
        }),
      ]),
    ];

    expect(describeValidationErrors(errors)).toEqual([
      { path: 'definition.trigger', message: 'trigger should not be empty' },
    ]);
  });

  it('keeps one entry per broken rule of the same field', () => {
    const errors = [
      validationError('password', {
        isString: 'password must be a string',
        minLength: 'password must be longer than or equal to 15 characters',
      }),
    ];

    expect(describeValidationErrors(errors)).toHaveLength(2);
  });
});
