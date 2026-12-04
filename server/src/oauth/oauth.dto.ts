import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

const MAX_LENGTH = 2048;

export class StartConnectionBody {
  @ApiProperty({
    example: 'http://localhost:5173/services',
    description: 'Page of the client to come back to, from the allow list',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_LENGTH)
  redirectTo: string;
}

export class FinishConnectionBody {
  @ApiProperty({ description: '"code" received on the page of redirectTo' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_LENGTH)
  code: string;

  @ApiProperty({ description: '"state" received on the page of redirectTo' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_LENGTH)
  state: string;
}

export class ConnectableServiceResponse {
  @ApiProperty({ example: 'github' })
  id: string;

  @ApiProperty({ example: 'GitHub' })
  name: string;

  @ApiProperty({ description: 'false when this server has no app for it' })
  available: boolean;

  @ApiProperty()
  connected: boolean;
}

export class AuthorizationResponse {
  @ApiProperty({ description: 'Send the browser of the user there' })
  url: string;
}
