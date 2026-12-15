/**
 * Keeps the tests away from the real database. Every test sees no DB_HOST, so
 * the application runs in memory; only test/database/ connects, through
 * TEST_DB_HOST, and always to TEST_DB_NAME. It empties that database, so
 * anything that could be the real one is refused.
 */
export function useTestDatabaseOnly(environment: NodeJS.ProcessEnv) {
  const { DB_HOST, DB_NAME, TEST_DB_NAME } = environment;
  if (DB_HOST) {
    if (!TEST_DB_NAME) {
      throw new Error('DB_HOST is set: set TEST_DB_NAME too to run the tests');
    }
    if (TEST_DB_NAME === (DB_NAME || 'area')) {
      throw new Error(
        'TEST_DB_NAME is the real database: the tests would delete its data',
      );
    }
    environment.TEST_DB_HOST = DB_HOST;
  }
  delete environment.DB_HOST;
  delete environment.DB_NAME;
}
