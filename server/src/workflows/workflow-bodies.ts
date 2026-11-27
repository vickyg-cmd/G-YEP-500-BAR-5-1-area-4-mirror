import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDefined,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

const NAME_MAX_LENGTH = 100;

export class CreateWorkflowBody {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(NAME_MAX_LENGTH)
  name: string;

  // Only checked for presence here. Its rules span several nodes, so
  // validateWorkflow() checks it in the service (research 04).
  @IsDefined()
  definition: unknown;
}

export class UpdateWorkflowBody {
  @IsBoolean()
  enabled: boolean;
}
