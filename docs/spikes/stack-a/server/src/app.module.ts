import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AreasModule } from './areas/areas.module.js';
import { DatabaseModule } from './database/database.module.js';
import { PingModule } from './ping/ping.module.js';

@Module({
  imports: [DatabaseModule, ScheduleModule.forRoot(), PingModule, AreasModule],
})
export class AppModule {}
