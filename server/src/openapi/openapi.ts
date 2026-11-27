import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';
import { SESSION_SCHEME } from './api-responses.decorator.js';

export const OPENAPI_PAGE_PATH = 'docs';

// The contract between the clients and the server (#76). It is built from the
// controllers and their decorators, and test/openapi.spec.ts fails when a route
// or a body field is missing from it.
export function buildOpenApiDocument(
  application: INestApplication,
): OpenAPIObject {
  const description = new DocumentBuilder()
    .setTitle('AREA API')
    .setDescription(
      'Every error has the same shape (ErrorResponse). Protected routes need `Authorization: Bearer <token>`, from POST /auth/login.',
    )
    .setVersion('0.1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        description: 'Session token from POST /auth/login',
      },
      SESSION_SCHEME,
    )
    .build();
  return SwaggerModule.createDocument(application, description);
}

/** The browsable page at /docs and the JSON description at /docs/openapi.json. */
export function serveOpenApiPage(application: INestApplication) {
  SwaggerModule.setup(
    OPENAPI_PAGE_PATH,
    application,
    () => buildOpenApiDocument(application),
    {
      jsonDocumentUrl: `${OPENAPI_PAGE_PATH}/openapi.json`,
      raw: ['json'],
    },
  );
}
