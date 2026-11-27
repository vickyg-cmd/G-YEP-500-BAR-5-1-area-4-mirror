import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// The error shape of src/errors/invalid-request.ts, described for the clients.

export class ErrorDetailResponse {
  @ApiProperty({ example: 'definition.steps[0].params.content' })
  path: string;

  @ApiProperty({
    example:
      'node "trigger" does not publish "password" (it publishes: fired_at, weekday)',
  })
  message: string;
}

export class ErrorResponse {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiProperty({ example: 'Invalid workflow' })
  message: string;

  @ApiPropertyOptional({
    type: [ErrorDetailResponse],
    description:
      'Only for a 400: one entry per problem, with the path of the field.',
  })
  errors?: ErrorDetailResponse[];
}
