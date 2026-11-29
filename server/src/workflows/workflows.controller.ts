import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Session, type CurrentSession } from '../auth/session.guard.js';
import { invalidRequest } from '../errors/invalid-request.js';
import {
  ApiInvalidRequest,
  ApiSessionRequired,
  ApiWorkflowNotFound,
} from '../openapi/api-responses.decorator.js';
import { CreateWorkflowBody, UpdateWorkflowBody } from './workflow-bodies.js';
import {
  RunResponse,
  WorkflowResponse,
  WorkflowSummaryResponse,
} from './workflow.responses.js';
import { WorkflowsService } from './workflows.service.js';

const INVALID_ID = 'The id is not a UUID';

// The id in the address, with the same error shape as a body field.
const workflowId = new ParseUUIDPipe({
  exceptionFactory: () =>
    invalidRequest(INVALID_ID, [{ path: 'id', message: INVALID_ID }]),
});

// Every route here needs a session (the global SessionGuard), and only reaches
// the workflows of the user who owns that session.
@ApiTags('workflows')
@ApiSessionRequired()
@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowsService: WorkflowsService) {}

  @Post()
  @ApiCreatedResponse({
    type: WorkflowResponse,
    description: 'Saved and enabled',
  })
  @ApiInvalidRequest(
    'Invalid body, or a definition that breaks a rule, with the path of each problem',
  )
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
  @ApiOkResponse({
    type: [WorkflowSummaryResponse],
    description: 'Oldest first',
  })
  listWorkflows(@Session() session: CurrentSession) {
    return this.workflowsService.listWorkflows(session.user.id);
  }

  @Get(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: WorkflowResponse })
  @ApiInvalidRequest(INVALID_ID)
  @ApiWorkflowNotFound()
  readWorkflow(
    @Session() session: CurrentSession,
    @Param('id', workflowId) id: string,
  ) {
    return this.workflowsService.readWorkflow(session.user.id, id);
  }

  // Enable or disable: { "enabled": true } or { "enabled": false }.
  @Patch(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: WorkflowResponse })
  @ApiInvalidRequest(
    `${INVALID_ID}, or the body is not { "enabled": true | false }`,
  )
  @ApiWorkflowNotFound()
  updateWorkflow(
    @Session() session: CurrentSession,
    @Param('id', workflowId) id: string,
    @Body() body: UpdateWorkflowBody,
  ) {
    return this.workflowsService.setWorkflowEnabled(
      session.user.id,
      id,
      body.enabled,
    );
  }

  @Get(':id/runs')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [RunResponse], description: 'Most recent first' })
  @ApiInvalidRequest(INVALID_ID)
  @ApiWorkflowNotFound()
  listRuns(
    @Session() session: CurrentSession,
    @Param('id', workflowId) id: string,
  ) {
    return this.workflowsService.listRuns(session.user.id, id);
  }
}
