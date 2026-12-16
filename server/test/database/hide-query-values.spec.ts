import { inspect } from 'node:util';
import { DataSource, QueryFailedError } from 'typeorm';
import { hideQueryValues } from '../../src/database/hide-query-values.js';

describe('a query the database refuses', () => {
  it('does not show its values in a log', async () => {
    const database = new DataSource({ type: 'postgres' });
    database.query = () =>
      Promise.reject(
        new QueryFailedError(
          'INSERT INTO service_tokens VALUES ($1)',
          ['a-secret-value'],
          new Error('permission denied'),
        ),
      );

    const error = await hideQueryValues(database)
      .query('INSERT')
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(QueryFailedError);
    expect(inspect(error)).toContain('permission denied');
    expect(inspect(error)).not.toContain('a-secret-value');
  });
});
