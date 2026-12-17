import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Area } from './area.entity.js';
import { AreasController } from './areas.controller.js';
import { TimerHooks } from './timer-hooks.js';

@Module({
  imports: [TypeOrmModule.forFeature([Area])],
  controllers: [AreasController],
  providers: [TimerHooks],
})
export class AreasModule {}
