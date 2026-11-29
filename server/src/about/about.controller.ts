import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { PublicRoute } from '../auth/public-route.decorator.js';
import { NodeRegistry } from '../nodes/node-registry.js';
import { AboutResponse } from './about.responses.js';
import { describeServices } from './describe-services.js';

@ApiTags('about')
@Controller()
export class AboutController {
  constructor(private readonly registry: NodeRegistry) {}

  // Public: a client reads the catalogue before the user has logged in.
  @PublicRoute()
  @Get('about.json')
  @ApiOkResponse({
    type: AboutResponse,
    description: 'The Services, Actions and REActions of this server',
  })
  describe(): AboutResponse {
    return describeServices(this.registry.listServices());
  }
}
