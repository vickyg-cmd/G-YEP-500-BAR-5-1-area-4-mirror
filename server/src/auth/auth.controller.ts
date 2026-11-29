import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  ApiInvalidRequest,
  ApiSessionRequired,
} from '../openapi/api-responses.decorator.js';
import { ErrorResponse } from '../openapi/error-response.js';
import { PublicUserResponse, SessionResponse } from './auth.responses.js';
import { AuthService, type PublicUser } from './auth.service.js';
import { LoginBody, RegisterBody } from './credentials.dto.js';
import { PublicRoute } from './public-route.decorator.js';
import { Session, type CurrentSession } from './session.guard.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @PublicRoute()
  @Post('register')
  @ApiCreatedResponse({ type: PublicUserResponse })
  @ApiInvalidRequest(
    'Email already used, invalid email, password shorter than 15 or longer than 128 characters, or unknown field',
  )
  register(@Body() body: RegisterBody): Promise<PublicUser> {
    return this.authService.register(body.email, body.password);
  }

  @PublicRoute()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: SessionResponse })
  @ApiInvalidRequest('Missing field or unknown field')
  @ApiUnauthorizedResponse({
    type: ErrorResponse,
    description: 'Invalid email or password (the same answer for both)',
  })
  logIn(@Body() body: LoginBody) {
    return this.authService.logIn(body.email, body.password);
  }

  // Deletes this session only: the user stays logged in on their other devices.
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiSessionRequired()
  @ApiNoContentResponse({ description: 'This token no longer works' })
  logOut(@Session() session: CurrentSession): Promise<void> {
    return this.authService.logOut(session.token);
  }

  // The protected route the milestone demo calls with and without a token.
  @Get('me')
  @ApiSessionRequired()
  @ApiOkResponse({ type: PublicUserResponse })
  showCurrentUser(@Session() session: CurrentSession): PublicUser {
    return session.user;
  }
}
