import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Redirect,
} from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiFoundResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { PublicRoute } from '../auth/public-route.decorator.js';
import { Session, type CurrentSession } from '../auth/session.guard.js';
import {
  ApiInvalidRequest,
  ApiSessionRequired,
} from '../openapi/api-responses.decorator.js';
import { ErrorResponse } from '../openapi/error-response.js';
import { OAuthConnectionService } from './oauth-connection.service.js';
import {
  AuthorizationResponse,
  ConnectableServiceResponse,
  FinishConnectionBody,
  StartConnectionBody,
} from './oauth.dto.js';

const ApiServiceNotFound = () =>
  ApiNotFoundResponse({
    type: ErrorResponse,
    description: 'Unknown service, or this server has no app for it',
  });

@ApiTags('services')
@Controller()
export class OAuthController {
  constructor(private readonly connections: OAuthConnectionService) {}

  @Get('services')
  @ApiSessionRequired()
  @ApiOkResponse({ type: [ConnectableServiceResponse] })
  listServices(@Session() session: CurrentSession) {
    return this.connections.listServices(session.user.id);
  }

  @Post('services/:service/authorization')
  @HttpCode(HttpStatus.OK)
  @ApiSessionRequired()
  @ApiOkResponse({ type: AuthorizationResponse })
  @ApiInvalidRequest(
    'Invalid body, or a redirect address not on the allow list',
  )
  @ApiServiceNotFound()
  startConnection(
    @Session() session: CurrentSession,
    @Param('service') service: string,
    @Body() body: StartConnectionBody,
  ) {
    return this.connections.startConnection(
      session.user.id,
      service,
      body.redirectTo,
    );
  }

  @Post('services/:service/connection')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiSessionRequired()
  @ApiNoContentResponse({ description: 'Connected: the token is stored' })
  @ApiInvalidRequest('Invalid body, or an unknown or expired state')
  @ApiServiceNotFound()
  @ApiBadGatewayResponse({
    type: ErrorResponse,
    description: 'The service refused the code',
  })
  finishConnection(
    @Session() session: CurrentSession,
    @Param('service') service: string,
    @Body() body: FinishConnectionBody,
  ): Promise<void> {
    return this.connections.finishConnection(
      session.user.id,
      service,
      body.code,
      body.state,
    );
  }

  // Called by the browser coming back from the provider, which has no session.
  // It stores nothing: see OAuthConnectionService.
  @PublicRoute()
  @Get('oauth/:service/callback')
  @Redirect()
  @Header('Referrer-Policy', 'no-referrer')
  @ApiQuery({ name: 'state', type: String })
  @ApiQuery({ name: 'code', type: String, required: false })
  @ApiFoundResponse({ description: 'To the page given when starting' })
  @ApiInvalidRequest('Unknown or expired state: the browser is not redirected')
  callback(
    @Param('service') service: string,
    @Query('state') state: unknown,
    @Query('code') code: unknown,
  ) {
    return {
      url: this.connections.returnAddress(service, state, code),
      statusCode: HttpStatus.FOUND,
    };
  }
}
