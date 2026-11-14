import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

// One second is the smallest step a timer can count without flooding the log.
const shortestIntervalInSeconds = 1;

export class CreateAreaRequest {
  @ApiProperty({ minimum: shortestIntervalInSeconds, example: 5 })
  @IsInt()
  @Min(shortestIntervalInSeconds)
  everySeconds!: number;

  @ApiProperty({ example: 'drink water' })
  @IsString()
  @IsNotEmpty()
  message!: string;
}
