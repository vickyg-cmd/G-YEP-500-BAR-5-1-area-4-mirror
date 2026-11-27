import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Session, type CurrentSession } from '../auth/session.guard.js';
import { CreateWorkflowBody, UpdateWorkflowBody } from './workflow-bodies.js';
import { WorkflowsService } from './workflows.service.js';

// Every route here needs a session (the global SessionGuard), and only reaches
// the workflows of the user who owns that session.
@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowsService: WorkflowsService) {}

  @Post()
  createWorkflow(
    @Session() session: CurrentSession,
    @Body() body: CreateWorkflowBody,
  ) {
    return this.workflowsService.createWorkflow(
      session.user.id,
      body.name,
      body.definition,
    );
  }

  @Get()
  listWorkflows(@Session() session: CurrentSession) {
    return this.workflowsService.listWorkflows(session.user.id);
  }

  @Get(':id')
  readWorkflow(
    @Session() session: CurrentSession,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.workflowsService.readWorkflow(session.user.id, id);
  }

  // Enable or disable: { "enabled": true } or { "enabled": false }.
  @Patch(':id')
  updateWorkflow(
    @Session() session: CurrentSession,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateWorkflowBody,
  ) {
    return this.workflowsService.setWorkflowEnabled(
      session.user.id,
      id,
      body.enabled,
    );
  }

  @Get(':id/runs')
  listRuns(
    @Session() session: CurrentSession,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.workflowsService.listRuns(session.user.id, id);
  }
}
