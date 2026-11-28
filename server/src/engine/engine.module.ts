import { Module } from '@nestjs/common';
import { NodesModule } from '../nodes/nodes.module.js';
import { WorkflowEngine } from './workflow-engine.js';

// The hook scheduler (#62) imports this module to run a workflow.
@Module({
  imports: [NodesModule],
  providers: [WorkflowEngine],
  exports: [WorkflowEngine],
})
export class EngineModule {}
