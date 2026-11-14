import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { publishApiDescription } from './api-description/publish-api-description.js';
import { AppModule } from './app.module.js';
import { readRequiredEnvironmentVariable } from './environment/read-required-environment-variable.js';

export async function createApplication(): Promise<NestExpressApplication> {
  const application =
    await NestFactory.create<NestExpressApplication>(AppModule);
  hideFrameworkName(application);
  refuseInvalidRequests(application);
  allowCallsFromWebClient(application);
  publishApiDescription(application);
  return application;
}

// Only our web client may call the server from a browser, not any website.
function allowCallsFromWebClient(application: NestExpressApplication) {
  application.enableCors({
    origin: readRequiredEnvironmentVariable('WEB_CLIENT_ADDRESS'),
  });
}

// Unknown fields are refused too, so a misspelled field is reported instead of ignored.
function refuseInvalidRequests(application: NestExpressApplication) {
  application.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );
}

// The X-Powered-By header tells attackers which framework we run.
function hideFrameworkName(application: NestExpressApplication) {
  application.disable('x-powered-by');
}
