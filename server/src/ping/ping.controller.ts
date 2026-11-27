import { Controller, Get } from '@nestjs/common';
import { PublicRoute } from '../auth/public-route.decorator.js';

@Controller('ping')
export class PingController {
  @PublicRoute()
  @Get()
  answerPingRequest() {
    return { status: 'ok' };
  }
}
