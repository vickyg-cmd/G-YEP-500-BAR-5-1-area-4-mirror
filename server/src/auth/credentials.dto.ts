import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

// The bodies of register and login. Fields that are not listed here are refused
// (see the ValidationPipe in create-application.ts).

// "  Ana@X.com " and "ana@x.com" are the same account.
function normalizeEmail({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

// 254 characters is the longest address an e-mail server accepts.
const EMAIL_MAX_LENGTH = 254;
// At least 15 characters, as NIST SP 800-63B-4 asks when the password is the
// only factor, and no composition rule (research 06). Passphrases are welcome.
// The maximum only stops someone from sending megabytes for argon2id to hash.
const PASSWORD_MIN_LENGTH = 15;
const PASSWORD_MAX_LENGTH = 128;

export class RegisterBody {
  @ApiProperty({
    example: 'ana@example.com',
    format: 'email',
    maxLength: EMAIL_MAX_LENGTH,
    description: 'Compared in lower case',
  })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'email must be a valid e-mail address' })
  @MaxLength(EMAIL_MAX_LENGTH)
  email: string;

  @ApiProperty({
    example: 'correct horse battery staple',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
  })
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;
}

// Login does not repeat the password rules: a wrong password is a 401, not a 400.
export class LoginBody {
  @ApiProperty({ example: 'ana@example.com', maxLength: EMAIL_MAX_LENGTH })
  @Transform(normalizeEmail)
  @IsString()
  @IsNotEmpty()
  @MaxLength(EMAIL_MAX_LENGTH)
  email: string;

  @ApiProperty({
    example: 'correct horse battery staple',
    maxLength: PASSWORD_MAX_LENGTH,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;
}
