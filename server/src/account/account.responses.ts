import { ApiProperty } from '@nestjs/swagger';
import { PublicUserResponse } from '../auth/auth.responses.js';
import {
  RunResponse,
  WorkflowResponse,
} from '../workflows/workflow.responses.js';

export class ExportedAccount extends PublicUserResponse {
  @ApiProperty({ format: 'date-time' })
  createdAt: Date;
}

export class ExportedWorkflow extends WorkflowResponse {
  @ApiProperty({ type: [RunResponse] })
  runs: RunResponse[];
}

export class DataExportResponse {
  @ApiProperty({ format: 'date-time' })
  exportedAt: Date;

  @ApiProperty({ type: ExportedAccount })
  account: ExportedAccount;

  @ApiProperty({ type: [String], example: ['github'] })
  connectedServices: string[];

  @ApiProperty({ type: [ExportedWorkflow] })
  workflows: ExportedWorkflow[];
}

export class AccountDeletedResponse {
  @ApiProperty({
    type: [String],
    example: [],
    description:
      'Services that did not confirm the revocation. Our copy of their token is destroyed all the same.',
  })
  notRevoked: string[];
}
