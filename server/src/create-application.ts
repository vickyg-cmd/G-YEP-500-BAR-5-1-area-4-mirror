import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { readRequiredEnvironmentVariable } from './environment/read-required-environment-variable.js';

export async function createApplication(): Promise<NestExpressApplication> {
  // Read first, so a missing setting stops the server before anything is created.
  const webClientAddress = readRequiredEnvironmentVariable('WEB_CLIENT_ADDRESS');
  const application =
    await NestFactory.create<NestExpressApplication>(AppModule);
  hideFrameworkName(application);
  allowCallsFromWebClient(application, webClientAddress);
  return application;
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
