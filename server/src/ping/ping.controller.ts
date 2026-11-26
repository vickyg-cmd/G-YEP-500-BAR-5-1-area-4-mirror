import { Controller, Get } from '@nestjs/common';

@Controller('ping')
export class PingController {
  @Get()
  answerPingRequest() {
    return { status: 'ok' };
  }
}
