import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDefined,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';
import { WorkflowDefinitionSchema } from './workflow.responses.js';

const NAME_MAX_LENGTH = 100;

export class CreateWorkflowBody {
  @ApiProperty({ example: 'Every 5 minutes', maxLength: NAME_MAX_LENGTH })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(NAME_MAX_LENGTH)
  name: string;

  // Only checked for presence here. Its rules span several nodes, so
  // validateWorkflow() checks it in the service (research 04).
  @ApiProperty({ type: WorkflowDefinitionSchema })
  @IsDefined()
  definition: unknown;
}

export class UpdateWorkflowBody {
  @ApiProperty({ description: 'false disables the workflow, true enables it' })
  @IsBoolean()
  enabled: boolean;
}
