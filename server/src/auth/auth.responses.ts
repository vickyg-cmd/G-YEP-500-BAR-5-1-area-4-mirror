import { ApiProperty } from '@nestjs/swagger';

// What the auth routes answer, described for the OpenAPI page.

export class PublicUserResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'ana@example.com' })
  email: string;
}

export class SessionResponse {
  @ApiProperty({
    description: 'Send it as `Authorization: Bearer <token>`',
    example: 'GrAubMjWuo5nv_0dsppZdJobEGGFKwIXLZ0ELlJSycI',
  })
  token: string;

  @ApiProperty({ format: 'date-time' })
  expiresAt: Date;
}
