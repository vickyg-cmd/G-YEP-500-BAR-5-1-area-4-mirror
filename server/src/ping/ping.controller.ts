import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { PublicRoute } from '../auth/public-route.decorator.js';

@ApiTags('ping')
@Controller('ping')
export class PingController {
  @PublicRoute()
  @Get()
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: { status: { type: 'string', example: 'ok' } },
    },
  })
  answerPingRequest() {
    return { status: 'ok' };
  }
}
