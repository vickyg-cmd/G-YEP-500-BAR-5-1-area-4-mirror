import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Area } from './area.entity.js';

const millisecondsPerSecond = 1000;

@Injectable()
export class TimerHooks implements OnApplicationBootstrap {
  private readonly logger = new Logger(TimerHooks.name);

  constructor(
    @InjectRepository(Area) private readonly savedAreas: Repository<Area>,
    private readonly scheduler: SchedulerRegistry,
  ) {}

  async onApplicationBootstrap() {
    const areas = await this.savedAreas.find();
    areas.forEach((area) => this.startTimerHook(area));
  }

  startTimerHook(area: Area) {
    const timer = setInterval(
      () => this.writeMessageToLog(area),
      area.everySeconds * millisecondsPerSecond,
    );
    // Registered timers are stopped by the scheduler when the server stops.
    this.scheduler.addInterval(`area-${area.id}`, timer);
  }

  private writeMessageToLog(area: Area) {
    this.logger.log(`area ${area.id} fired: ${area.message}`);
  }
}
