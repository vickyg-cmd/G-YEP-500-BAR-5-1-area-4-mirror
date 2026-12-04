import {
  Controller,
  Get,
  Header,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import { PublicRoute } from '../auth/public-route.decorator.js';
import { withTimeout } from '../hooks/with-timeout.js';
import {
  RUNS_REPOSITORY,
  type RunsRepository,
} from '../runs/runs.repository.js';
import { formatMetrics } from './format-metrics.js';

// Under the one second the answer has to take, so a stuck database gives an error.
const READ_TIMEOUT_IN_MILLISECONDS = 800;

@ApiTags('metrics')
@Controller('metrics')
export class MetricsController {
  constructor(@Inject(RUNS_REPOSITORY) private readonly runs: RunsRepository) {}

  // Open, as Prometheus has no session: only counts and workflow ids.
  @PublicRoute()
  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  @ApiProduces('text/plain')
  @ApiOkResponse({
    description: 'Prometheus text format',
    schema: { type: 'string', example: 'area_runs{outcome="failed"} 1' },
  })
  async getMetrics(): Promise<string> {
    try {
      const summaries = await withTimeout(
        this.runs.summarizeRuns(),
        READ_TIMEOUT_IN_MILLISECONDS,
        'the run records did not answer in time',
      );
      return formatMetrics(summaries);
    } catch {
      // No detail: a database error can carry the connection string.
      throw new ServiceUnavailableException('The metrics cannot be read');
    }
  }
}
