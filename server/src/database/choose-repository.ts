import type { Provider, Type } from '@nestjs/common';

/**
 * The PostgreSQL version of a repository when the database is configured
 * (DB_HOST is set, as in AppModule), the in-memory one otherwise: the tests
 * then run without a database. The services only know the interface, so they
 * do not change.
 */
export function chooseRepository(
  token: symbol,
  postgres: Type,
  inMemory: Type,
): Provider {
  return {
    provide: token,
    useClass: process.env.DB_HOST ? postgres : inMemory,
  };
}
