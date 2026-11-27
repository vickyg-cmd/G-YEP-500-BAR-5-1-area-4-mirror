import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { PingModule } from './ping/ping.module.js';

@Module({
  imports: [AuthModule, PingModule],
})
export class AppModule {}
