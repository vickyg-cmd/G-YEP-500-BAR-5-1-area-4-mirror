import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { PublicRoute } from '../auth/public-route.decorator.js';
import { HealthService } from './health.service.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @PublicRoute()
  @Get()
  @HttpCode(200)
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['status', 'dependencies'],
      properties: {
        status: { type: 'string', enum: ['ok', 'error'], example: 'ok' },
        dependencies: {
          type: 'object',
          additionalProperties: {
            type: 'object',
            required: ['status', 'required'],
            properties: {
              status: { type: 'string', enum: ['up', 'down'], example: 'up' },
              required: { type: 'boolean', example: true },
            },
          },
          example: { database: { status: 'up', required: true } },
        },
      },
    },
  })
  async getHealth() {
    return this.health.check();
  }
}
