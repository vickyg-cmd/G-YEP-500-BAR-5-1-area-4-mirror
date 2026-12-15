import { useTestDatabaseOnly } from './test-database.js';

function prepare(environment: NodeJS.ProcessEnv) {
  useTestDatabaseOnly(environment);
  return environment;
}

describe('the database of the tests', () => {
  it('hides the real database, and gives the test one another name', () => {
    expect(
      prepare({ DB_HOST: 'localhost', DB_NAME: 'area', TEST_DB_NAME: 'test' }),
    ).toEqual({ TEST_DB_HOST: 'localhost', TEST_DB_NAME: 'test' });
  });

  it('asks for nothing without a database', () => {
    expect(prepare({ DB_NAME: 'area' })).toEqual({});
  });

  it.each([
    ['missing', { DB_NAME: 'area' }],
    ['the real one', { DB_NAME: 'area', TEST_DB_NAME: 'area' }],
    ['the default name of the real one', { TEST_DB_NAME: 'area' }],
  ])('refuses a test database that is %s', (_name, names) => {
    expect(() => prepare({ DB_HOST: 'localhost', ...names })).toThrow(
      'TEST_DB_NAME',
    );
  });

  it('is prepared for every test file', () => {
    expect(process.env.DB_HOST).toBeUndefined();
    expect(process.env.DB_NAME).toBeUndefined();
  });
});
