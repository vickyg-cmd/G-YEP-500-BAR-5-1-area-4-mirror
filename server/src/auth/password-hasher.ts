import { Injectable } from '@nestjs/common';
import { hash, verify, type Algorithm } from '@node-rs/argon2';
import { randomBytes } from 'node:crypto';

// argon2id at the OWASP minimum: 19 MiB of memory, 2 passes, 1 thread.
// Chosen and measured in docs/research/01-password-hashing.md.
// Each hash stores its own settings, so raising them later needs no migration.
const ARGON2ID_SETTINGS = {
  // 2 is Algorithm.Argon2id. The library declares it as a const enum, which our
  // build (isolatedModules) cannot read; the test checks the hash says argon2id.
  algorithm: 2 as Algorithm,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

@Injectable()
export class PasswordHasher {
  // Hash of a random value nobody knows. Login verifies it for an unknown email,
  // so an unknown email takes as long to refuse as a wrong password.
  private dummyHash: Promise<string> | undefined;

  hashPassword(password: string): Promise<string> {
    return hash(password, ARGON2ID_SETTINGS);
  }

  isPasswordCorrect(passwordHash: string, password: string): Promise<boolean> {
    return verify(passwordHash, password);
  }

  // Spends the same time as isPasswordCorrect, and always refuses.
  async spendTimeOfOneVerification(password: string): Promise<false> {
    this.dummyHash ??= this.hashPassword(randomBytes(32).toString('hex'));
    await verify(await this.dummyHash, password);
    return false;
  }
}
