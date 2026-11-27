export interface User {
  id: string;
  /** Always lower case, so "Ana@x.com" and "ana@x.com" are the same account. */
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export class EmailAlreadyUsedError extends Error {
  constructor() {
    super('Email already used');
  }
}

// Where users are stored. The services only know this interface, so the
// in-memory version can be replaced by PostgreSQL (#56) without touching them.
export interface UsersRepository {
  /** Throws EmailAlreadyUsedError when the email is taken. */
  createUser(email: string, passwordHash: string): Promise<User>;
  findUserByEmail(email: string): Promise<User | undefined>;
  findUserById(id: string): Promise<User | undefined>;
}

export const USERS_REPOSITORY = Symbol('UsersRepository');
