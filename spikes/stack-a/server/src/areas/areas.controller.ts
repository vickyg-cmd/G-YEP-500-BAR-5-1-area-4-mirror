import { Body, Controller, Get, Post } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Area } from './area.entity.js';
import { CreateAreaRequest } from './create-area.request.js';
import { TimerHooks } from './timer-hooks.js';

@Controller('areas')
export class AreasController {
  constructor(
    @InjectRepository(Area) private readonly savedAreas: Repository<Area>,
    private readonly timerHooks: TimerHooks,
  ) {}

  @Post()
  async createArea(@Body() request: CreateAreaRequest) {
    const savedArea = await this.savedAreas.save(
      this.savedAreas.create(request),
    );
    this.timerHooks.startTimerHook(savedArea);
    return savedArea;
  }

  @Get()
  listAreas() {
    return this.savedAreas.find({ order: { id: 'ASC' } });
  }
}
