import { Module } from '@nestjs/common';
import { chooseRepository } from '../database/choose-repository.js';
import { createTokenCipher } from './create-token-cipher.js';
import { InMemoryServiceTokensRepository } from './in-memory-service-tokens.repository.js';
import { OAuthClient } from './oauth-client.js';
import { OAuthConnectionService } from './oauth-connection.service.js';
import { OAuthTokenService } from './oauth-token.service.js';
import { OAuthController } from './oauth.controller.js';
import { PostgresServiceTokensRepository } from './postgres-service-tokens.repository.js';
import { SERVICE_TOKENS_REPOSITORY } from './service-tokens.repository.js';
import { TOKEN_CIPHER } from './token-cipher.js';
import { TokenKeyRotation } from './token-key-rotation.js';

@Module({
  controllers: [OAuthController],
  providers: [
    OAuthClient,
    OAuthTokenService,
    OAuthConnectionService,
    chooseRepository(
      SERVICE_TOKENS_REPOSITORY,
      PostgresServiceTokensRepository,
      InMemoryServiceTokensRepository,
    ),
    { provide: TOKEN_CIPHER, useFactory: createTokenCipher },
    TokenKeyRotation,
  ],
  exports: [OAuthTokenService],
})
export class OAuthModule {}
