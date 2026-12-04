import { Module } from '@nestjs/common';
import { chooseRepository } from '../database/choose-repository.js';
import { InMemoryServiceTokensRepository } from './in-memory-service-tokens.repository.js';
import { OAuthClient } from './oauth-client.js';
import { OAuthTokenService } from './oauth-token.service.js';
import { PostgresServiceTokensRepository } from './postgres-service-tokens.repository.js';
import { SERVICE_TOKENS_REPOSITORY } from './service-tokens.repository.js';
import { PlainTextTokenCipher, TOKEN_CIPHER } from './token-cipher.js';

@Module({
  providers: [
    OAuthClient,
    OAuthTokenService,
    chooseRepository(
      SERVICE_TOKENS_REPOSITORY,
      PostgresServiceTokensRepository,
      InMemoryServiceTokensRepository,
    ),
    // #132 swaps this for the real cipher.
    { provide: TOKEN_CIPHER, useClass: PlainTextTokenCipher },
  ],
  exports: [OAuthTokenService],
})
export class OAuthModule {}
