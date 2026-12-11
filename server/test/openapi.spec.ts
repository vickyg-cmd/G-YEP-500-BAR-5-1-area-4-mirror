// Contract test (#76): the OpenAPI description must say what the code does.
// It fails when a route, a body field or an error answer is missing from the
// description, so a forgotten decorator (the limit found in the Stack A spike)
// cannot reach main unnoticed.

import {
  METHOD_METADATA,
  PATH_METADATA,
  ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants.js';
import { RouteParamtypes } from '@nestjs/common/enums/route-paramtypes.enum.js';
import { RequestMethod } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { OpenAPIObject } from '@nestjs/swagger';
import { getMetadataStorage } from 'class-validator';
import request from 'supertest';
import { IS_PUBLIC_ROUTE } from '../src/auth/public-route.decorator.js';
import { createApplication } from '../src/create-application.js';
import { buildOpenApiDocument } from '../src/openapi/openapi.js';

// The swagger package does not export these types, so they are read from OpenAPIObject.
type OperationObject = NonNullable<OpenAPIObject['paths'][string]['get']>;
interface SchemaObject {
  properties?: Record<string, unknown>;
  required?: string[];
}

function sortedText(values: Iterable<string>): string[] {
  return [...values].sort((a, b) => a.localeCompare(b));
}

type Constructor = new (...args: never[]) => unknown;

interface Route {
  /** For example "GET /workflows/{id}", as OpenAPI writes it. */
  name: string;
  method: string;
  path: string;
  handler: (...args: unknown[]) => unknown;
  isPublic: boolean;
  bodyClass: Constructor | undefined;
}

// Built at load time, because it.each() needs the list of routes before the tests run.
vi.stubEnv('WEB_CLIENT_ADDRESS', 'http://localhost:5173');
const application: NestExpressApplication = await createApplication();
await application.init();
const document: OpenAPIObject = buildOpenApiDocument(application);

afterAll(async () => {
  await application.close();
  vi.unstubAllEnvs();
});

/** Every route of every controller, read from NestJS's own metadata. */
function listRoutes(): Route[] {
  const routes: Route[] = [];
  for (const module of application.get(ModulesContainer).values()) {
    for (const wrapper of module.controllers.values()) {
      const controller = wrapper.metatype as Constructor;
      const prefix = Reflect.getMetadata(PATH_METADATA, controller) as string;
      const prototype = controller.prototype as Record<string, unknown>;
      for (const methodName of Object.getOwnPropertyNames(prototype)) {
        const handler = prototype[methodName] as Route['handler'];
        const requestMethod = Reflect.getMetadata(METHOD_METADATA, handler) as
          RequestMethod | undefined;
        if (methodName === 'constructor' || requestMethod === undefined) {
          continue;
        }
        const ownPath = Reflect.getMetadata(PATH_METADATA, handler) as string;
        const path =
          `/${[prefix, ownPath].filter((part) => part && part !== '/').join('/')}`.replace(
            /:(\w+)/g,
            '{$1}',
          );
        const method = RequestMethod[requestMethod].toLowerCase();
        routes.push({
          name: `${method.toUpperCase()} ${path}`,
          method,
          path,
          handler,
          isPublic: Reflect.getMetadata(IS_PUBLIC_ROUTE, handler) === true,
          bodyClass: findBodyClass(controller, methodName),
        });
      }
    }
  }
  return routes;
}

function findBodyClass(controller: Constructor, methodName: string) {
  const parameters = (Reflect.getMetadata(
    ROUTE_ARGS_METADATA,
    controller,
    methodName,
  ) ?? {}) as Record<string, { index: number }>;
  const types = Reflect.getMetadata(
    'design:paramtypes',
    controller.prototype as object,
    methodName,
  ) as Constructor[];
  const body = Object.entries(parameters).find(([key]) =>
    key.startsWith(`${RouteParamtypes.BODY}:`),
  );
  return body ? types[body[1].index] : undefined;
}

function operationOf(route: Route): OperationObject | undefined {
  const pathItem = document.paths[route.path] as
    Record<string, OperationObject> | undefined;
  return pathItem?.[route.method];
}

/** The fields the server validates, and which of them it requires. */
function validatedFields(bodyClass: Constructor) {
  const metadata = getMetadataStorage().getTargetValidationMetadatas(
    bodyClass,
    '',
    false,
    false,
  );
  const fields = new Set(metadata.map((rule) => rule.propertyName));
  const optional = new Set(
    metadata
      .filter((rule) => rule.type === 'conditionalValidation')
      .map((rule) => rule.propertyName),
  );
  return {
    fields: sortedText(fields),
    required: sortedText([...fields].filter((field) => !optional.has(field))),
  };
}

const allRoutes = listRoutes();

describe('the OpenAPI description', () => {
  it('is served as a browsable page and as JSON', async () => {
    const page = await request(application.getHttpServer()).get('/docs/');
    const json = await request(application.getHttpServer()).get(
      '/docs/openapi.json',
    );

    expect(page.status).toBe(200);
    expect(page.text).toContain('swagger-ui');
    expect(json.status).toBe(200);
    expect(sortedText(Object.keys((json.body as OpenAPIObject).paths))).toEqual(
      sortedText(Object.keys(document.paths)),
    );
  });

  it('lists exactly the routes of the controllers', () => {
    const described = Object.entries(document.paths).flatMap(([path, item]) =>
      Object.keys(item as object).map(
        (method) => `${method.toUpperCase()} ${path}`,
      ),
    );

    expect(sortedText(described)).toEqual(
      sortedText(allRoutes.map((route) => route.name)),
    );
    expect(described.length).toBeGreaterThanOrEqual(10);
  });

  it.each(allRoutes.map((route) => [route.name, route] as const))(
    '%s: documents its success and error answers',
    (_name, route) => {
      const operation = operationOf(route)!;
      const statuses = Object.keys(operation.responses);

      // 3xx too: the OAuth2 callback succeeds by redirecting the browser.
      expect(statuses.some((status) => /^[23]/.test(status))).toBe(true);
      if (!route.isPublic) {
        expect(statuses).toContain('401');
        expect(operation.security).toEqual([{ session: [] }]);
      }
      if (route.bodyClass || route.path.includes('{')) {
        expect(statuses).toContain('400');
      }
      if (route.path.includes('{id}')) {
        expect(statuses).toContain('404');
      }
      for (const status of statuses.filter((code) => /^[45]/.test(code))) {
        expect(JSON.stringify(operation.responses[status])).toContain(
          'ErrorResponse',
        );
      }
    },
  );

  it.each(
    allRoutes
      .filter((route) => route.bodyClass)
      .map((route) => [route.name, route] as const),
  )('%s: describes every body field the server validates', (_name, route) => {
    const bodyClass = route.bodyClass!;
    const schema = document.components?.schemas?.[
      bodyClass.name
    ] as SchemaObject;
    const { fields, required } = validatedFields(bodyClass);

    expect(schema, `no schema for ${bodyClass.name}`).toBeDefined();
    // Both ways: a field missing from the description, or a described field the
    // server would refuse as unknown, both fail.
    expect(sortedText(Object.keys(schema.properties ?? {}))).toEqual(fields);
    expect(sortedText(schema.required ?? [])).toEqual(required);
    expect(JSON.stringify(operationOf(route)!.requestBody)).toContain(
      `#/components/schemas/${bodyClass.name}`,
    );
  });
});
