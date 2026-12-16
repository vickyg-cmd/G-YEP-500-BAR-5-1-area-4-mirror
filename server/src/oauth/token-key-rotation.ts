import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import {
  SERVICE_TOKENS_REPOSITORY,
  type ServiceTokensRepository,
} from './service-tokens.repository.js';
import { TOKEN_CIPHER, type TokenCipher } from './token-cipher.js';

/** Encrypts again, when the server starts, what a previous key encrypted. */
@Injectable()
export class TokenKeyRotation implements OnApplicationBootstrap {
  private readonly logger = new Logger(TokenKeyRotation.name);

  constructor(
    @Inject(SERVICE_TOKENS_REPOSITORY)
    private readonly tokens: ServiceTokensRepository,
    @Inject(TOKEN_CIPHER) private readonly cipher: TokenCipher,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const old = (await this.tokens.listAllTokens()).filter(
      (token) => !this.cipher.usesCurrentKey(token.encryptedToken),
    );
    if (old.length === 0) {
      return;
    }
    let unreadable = 0;
    for (const token of old) {
      let text: string;
      try {
        text = this.cipher.decrypt(token.encryptedToken, token);
      } catch {
        unreadable++;
        continue;
      }
      await this.tokens.replaceEncryptedToken(
        token,
        this.cipher.encrypt(text, token),
      );
    }
    this.logger.log(
      `Key rotation: ${old.length - unreadable} tokens moved to the current key`,
    );
    if (unreadable > 0) {
      this.logger.warn(
        `Key rotation: ${unreadable} tokens cannot be read, their users must connect again`,
      );
    }
  }
}
