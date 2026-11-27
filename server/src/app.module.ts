import { Module } from '@nestjs/common';
import { PingModule } from './ping/ping.module.js';

@Module({
  imports: [PingModule],
})
export class AppModule {}
