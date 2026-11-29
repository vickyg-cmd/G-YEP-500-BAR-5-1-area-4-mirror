import { ApiProperty } from '@nestjs/swagger';

// The format of about.json. It does not change when a node type is added.
// A change of shape must raise ABOUT_VERSION, so clients can tell.

export const ABOUT_VERSION = 1;

export class AboutParameterResponse {
  @ApiProperty({ example: 'content' })
  name: string;

  @ApiProperty({ example: 'Text of the task' })
  description: string;

  @ApiProperty()
  required: boolean;
}

export class AboutNodeTypeResponse {
  @ApiProperty({
    example: 'todoist.create_task',
    description: 'The "type" of a node in a workflow definition',
  })
  id: string;

  @ApiProperty({ example: 'Create a task' })
  description: string;

  @ApiProperty({ type: [AboutParameterResponse] })
  parameters: AboutParameterResponse[];

  @ApiProperty({
    type: [String],
    example: ['task_id', 'url'],
    description: 'Keys later nodes read as {{ <node id>.<key> }}',
  })
  publishes: string[];
}

export class AboutServiceResponse {
  @ApiProperty({ example: 'todoist' })
  id: string;

  @ApiProperty({ example: 'Todoist' })
  name: string;

  @ApiProperty({ example: 'A to-do list.' })
  description: string;

  @ApiProperty({
    type: [AboutNodeTypeResponse],
    description: 'Triggers. May be empty',
  })
  actions: AboutNodeTypeResponse[];

  @ApiProperty({ type: [AboutNodeTypeResponse], description: 'May be empty' })
  reactions: AboutNodeTypeResponse[];
}

export class AboutResponse {
  @ApiProperty({
    example: ABOUT_VERSION,
    description: 'Version of this format',
  })
  version: number;

  @ApiProperty({ type: [AboutServiceResponse] })
  services: AboutServiceResponse[];
}
