import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { AuthService, type PublicUser } from './auth.service.js';
import { LoginBody, RegisterBody } from './credentials.dto.js';
import { PublicRoute } from './public-route.decorator.js';
import { Session, type CurrentSession } from './session.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @PublicRoute()
  @Post('register')
  register(@Body() body: RegisterBody): Promise<PublicUser> {
    return this.authService.register(body.email, body.password);
  }

  @PublicRoute()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  logIn(@Body() body: LoginBody) {
    return this.authService.logIn(body.email, body.password);
  }

  // Deletes this session only: the user stays logged in on their other devices.
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logOut(@Session() session: CurrentSession): Promise<void> {
    return this.authService.logOut(session.token);
  }

  // The protected route the milestone demo calls with and without a token.
  @Get('me')
  showCurrentUser(@Session() session: CurrentSession): PublicUser {
    return session.user;
  }
}
