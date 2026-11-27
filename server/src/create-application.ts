import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import {
  describeValidationErrors,
  invalidRequest,
} from './errors/invalid-request.js';
import { serveOpenApiPage } from './openapi/openapi.js';
import { readRequiredEnvironmentVariable } from './environment/read-required-environment-variable.js';

export async function createApplication(): Promise<NestExpressApplication> {
  // Read first, so a missing setting stops the server before anything is created.
  const webClientAddress = readRequiredEnvironmentVariable('WEB_CLIENT_ADDRESS');
  const application =
    await NestFactory.create<NestExpressApplication>(AppModule);
  hideFrameworkName(application);
  allowCallsFromWebClient(application, webClientAddress);
  checkEveryRequestBody(application);
  serveOpenApiPage(application);
  return application;
}

// Every body is checked against its class (for example RegisterBody) before the
// route runs. A missing or wrong field is a 400, and an unknown field is refused,
// so a client cannot slip in a field such as "isAdmin".
function checkEveryRequestBody(application: NestExpressApplication) {
  application.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) =>
        invalidRequest(
          'Invalid request body',
          describeValidationErrors(errors),
        ),
    }),
  );
}

// Only our web client may call the server from a browser, not any website.
function allowCallsFromWebClient(
  application: NestExpressApplication,
  webClientAddress: string,
) {
  application.enableCors({ origin: webClientAddress });
}

// The X-Powered-By header tells attackers which framework we run.
function hideFrameworkName(application: NestExpressApplication) {
  application.disable('x-powered-by');
}
