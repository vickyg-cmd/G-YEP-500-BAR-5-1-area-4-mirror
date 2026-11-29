import { Module } from '@nestjs/common';
import { NodesModule } from '../nodes/nodes.module.js';
import { AboutController } from './about.controller.js';

@Module({
  imports: [NodesModule],
  controllers: [AboutController],
})
export class AboutModule {}
