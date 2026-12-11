import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import {
  SESSIONS_REPOSITORY,
  type SessionsRepository,
} from '../auth/sessions.repository.js';
import { readOptionalWholeNumber } from '../environment/read-optional-whole-number.js';
import {
  RUNS_REPOSITORY,
  type RunsRepository,
} from '../runs/runs.repository.js';

const DEFAULT_RETENTION_IN_DAYS = 90;
const MAXIMUM_RETENTION_IN_DAYS = 3650;
const HOUR_IN_MILLISECONDS = 60 * 60 * 1000;
const DAY_IN_MILLISECONDS = 24 * HOUR_IN_MILLISECONDS;

// Enforces how long we keep data (docs/data-inventory.md): at start, then every
// hour. A run record can hold personal data, such as the title of an issue.
@Injectable()
export class DataRetention
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(DataRetention.name);
  // Read here, so a wrong setting stops the server from starting.
  private readonly retentionInDays = readOptionalWholeNumber(
    'RUN_RETENTION_IN_DAYS',
    DEFAULT_RETENTION_IN_DAYS,
    MAXIMUM_RETENTION_IN_DAYS,
  );
  private timer: NodeJS.Timeout | undefined;

  constructor(
    @Inject(RUNS_REPOSITORY) private readonly runs: RunsRepository,
    @Inject(SESSIONS_REPOSITORY) private readonly sessions: SessionsRepository,
  ) {}

  onApplicationBootstrap() {
    void this.deleteOldData(new Date());
    this.timer = setInterval(
      () => void this.deleteOldData(new Date()),
      HOUR_IN_MILLISECONDS,
    );
    this.timer.unref();
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }

  async deleteOldData(now: Date): Promise<void> {
    try {
      const oldest = new Date(
        now.getTime() - this.retentionInDays * DAY_IN_MILLISECONDS,
      );
      const deleted = await this.runs.deleteRunsStartedBefore(oldest);
      await this.sessions.deleteExpiredSessions(now);
      if (deleted > 0) {
        this.logger.log(
          `${deleted} runs older than ${this.retentionInDays} days were deleted`,
        );
      }
    } catch {
      // Tried again in an hour. No detail: a database error can hold values.
      this.logger.error('The old data could not be deleted');
    }
  }
}
