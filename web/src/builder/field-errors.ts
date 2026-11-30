import type { FieldError } from '../api/api-error.ts';

export function findMessages(fieldErrors: FieldError[], path: string): string[] {
  return fieldErrors
    .filter((fieldError) => fieldError.path === path)
    .map((fieldError) => fieldError.message);
}
