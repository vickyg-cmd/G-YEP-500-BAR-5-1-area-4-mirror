export const SERVER_UNREACHABLE_STATUS = 0;

export interface FieldError {
  path: string;
  message: string;
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly fieldErrors: FieldError[];

  constructor(statusCode: number, message: string, fieldErrors: FieldError[]) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}
