import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

// Every error the server sends has the same shape, so both clients read it the same way:
//   { "statusCode": 400, "error": "Bad Request", "message": "...", "errors": [{ "path", "message" }] }
// "errors" is only there for a 400, with one entry per problem, so a form can
// show each message next to its field.
export interface ErrorDetail {
  path: string;
  message: string;
}

export function invalidRequest(
  message: string,
  errors: ErrorDetail[],
): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message,
    errors,
  });
}

// class-validator nests its errors by field. This turns them into one list of paths.
export function describeValidationErrors(
  validationErrors: ValidationError[],
  parentPath = '',
): ErrorDetail[] {
  return validationErrors.flatMap((validationError) => {
    const path = parentPath
      ? `${parentPath}.${validationError.property}`
      : validationError.property;
    const ownErrors = Object.values(validationError.constraints ?? {}).map(
      (message) => ({ path, message }),
    );
    return [
      ...ownErrors,
      ...describeValidationErrors(validationError.children ?? [], path),
    ];
  });
}
