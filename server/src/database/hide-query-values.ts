import { DataSource, QueryFailedError } from 'typeorm';

/**
 * A refused query keeps its values (tokens, password hashes), and Nest logs
 * the whole error. Hidden here, they are still there for the code.
 */
export function hideQueryValues(database: DataSource): DataSource {
  const query = database.query.bind(database) as DataSource['query'];
  database.query = async (...call: Parameters<DataSource['query']>) => {
    try {
      return await query(...call);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        Object.defineProperty(error, 'parameters', { enumerable: false });
      }
      throw error;
    }
  };
  return database;
}
