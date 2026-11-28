import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// What the workflow routes answer, and the shape of a definition, described for
// the OpenAPI page. The rules a definition must follow are checked by
// validateWorkflow() and listed in the server README.

export class NodeSchema {
  @ApiProperty({
    example: 'first_task',
    description:
      '"trigger" for the trigger. Others: [a-z][a-z0-9_]*, at most 32, unique',
  })
  id: string;

  @ApiProperty({
    example: 'todoist.create_task',
    description: 'A node type of the catalogue',
  })
  type: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    example: { content: 'Fired on {{ trigger.weekday }}' },
    description:
      'Values may use {{ <node id>.<key> }} to read a key published earlier',
  })
  params: Record<string, string>;
}

export class ConditionSchema {
  @ApiProperty({
    example: 'trigger.weekday',
    description: 'A key path, without braces',
  })
  left: string;

  @ApiProperty({ enum: ['equals', 'contains'] })
  operator: 'equals' | 'contains';

  @ApiProperty({
    example: 'monday',
    description: 'A literal, without placeholders',
  })
  right: string;

  @ApiProperty({
    type: [NodeSchema],
    description: 'Reactions when the condition is true',
  })
  // A documentation class, never awaited: see workflow-definition.ts.
  // oxlint-disable-next-line unicorn/no-thenable
  then: NodeSchema[];

  @ApiProperty({
    type: [NodeSchema],
    description: 'Reactions when the condition is false',
  })
  else: NodeSchema[];
}

export class WorkflowDefinitionSchema {
  @ApiProperty({ type: NodeSchema })
  trigger: NodeSchema;

  @ApiProperty({
    type: [NodeSchema],
    description: 'Reactions, in order. No maximum',
  })
  steps: NodeSchema[];

  @ApiPropertyOptional({
    type: ConditionSchema,
    description: 'At most one, after the steps. Its branches end the workflow',
  })
  condition?: ConditionSchema;
}

export class WorkflowSummaryResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Every 5 minutes' })
  name: string;

  @ApiProperty()
  enabled: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt: Date;
}

export class WorkflowResponse extends WorkflowSummaryResponse {
  @ApiProperty({ type: WorkflowDefinitionSchema })
  definition: WorkflowDefinitionSchema;
}

export class RunNodeResponse {
  @ApiProperty({ example: 'first_task' })
  nodeId: string;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'string' } })
  input: Record<string, string>;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'string' } })
  output: Record<string, string>;

  @ApiPropertyOptional({ description: 'Why this node failed' })
  error?: string;
}

export class RunConditionResponse {
  @ApiPropertyOptional({
    description: 'true ran "then", false ran "else". Missing if it failed',
  })
  result?: boolean;

  @ApiPropertyOptional({ description: 'Why the condition failed' })
  error?: string;
}

export class RunResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  workflowId: string;

  @ApiProperty({ format: 'date-time' })
  startedAt: Date;

  @ApiPropertyOptional({
    format: 'date-time',
    description: 'Missing while running',
  })
  finishedAt?: Date;

  @ApiProperty({ enum: ['running', 'succeeded', 'failed'] })
  outcome: 'running' | 'succeeded' | 'failed';

  @ApiProperty({ type: [RunNodeResponse] })
  nodes: RunNodeResponse[];

  @ApiPropertyOptional({
    type: RunConditionResponse,
    description: 'Only for a run that reached the condition',
  })
  condition?: RunConditionResponse;
}
