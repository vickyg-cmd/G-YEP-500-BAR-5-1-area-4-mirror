import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponse } from './error-response.js';

export const SESSION_SCHEME = 'session';

/** For every route without @PublicRoute(): the token, and the 401 without it. */
export const ApiSessionRequired = () =>
  applyDecorators(
    ApiBearerAuth(SESSION_SCHEME),
    ApiUnauthorizedResponse({
      type: ErrorResponse,
      description: 'Missing, invalid or expired session token',
    }),
  );

export const ApiInvalidRequest = (description: string) =>
  ApiBadRequestResponse({ type: ErrorResponse, description });

export const ApiWorkflowNotFound = () =>
  ApiNotFoundResponse({
    type: ErrorResponse,
    description:
      'No workflow with this id belongs to the user (it may not exist, or belong to someone else)',
  });
