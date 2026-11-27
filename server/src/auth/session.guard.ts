import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthService, type PublicUser } from './auth.service.js';
import { IS_PUBLIC_ROUTE } from './public-route.decorator.js';

/** What the guard attaches to the request once the token is checked. */
export interface CurrentSession {
  user: PublicUser;
  token: string;
}

type RequestWithSession = Request & { session?: CurrentSession };

// Runs before every route (registered as APP_GUARD in auth.module.ts).
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.isPublicRoute(context)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<RequestWithSession>();
    const token = readBearerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedException('Missing session token');
    }
    const user = await this.authService.findUserBySessionToken(token);
    if (!user) {
      throw new UnauthorizedException('Invalid or expired session token');
    }
    request.session = { user, token };
    return true;
  }

  private isPublicRoute(context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_ROUTE, [
        context.getHandler(),
        context.getClass(),
      ]) === true
    );
  }
}

// "Authorization: Bearer <token>", as documented for both clients (research 02).
function readBearerToken(header: string | undefined): string | undefined {
  return /^Bearer (\S+)$/i.exec(header ?? '')?.[1];
}

/** In a protected route: the session the guard checked. */
export const Session = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentSession => {
    const request = context.switchToHttp().getRequest<RequestWithSession>();
    if (!request.session) {
      // Only happens if the decorator is used on a public route: a bug, not a user error.
      throw new Error('@Session() used on a route without a session');
    }
    return request.session;
  },
);
