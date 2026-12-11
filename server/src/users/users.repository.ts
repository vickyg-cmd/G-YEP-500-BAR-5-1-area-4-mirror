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
// in-memory version and the PostgreSQL one are swapped without touching them.
export interface UsersRepository {
  /** Throws EmailAlreadyUsedError when the email is taken. */
  createUser(email: string, passwordHash: string): Promise<User>;
  findUserByEmail(email: string): Promise<User | undefined>;
  findUserById(id: string): Promise<User | undefined>;
  deleteUser(id: string): Promise<void>;
}

export const USERS_REPOSITORY = Symbol('UsersRepository');
