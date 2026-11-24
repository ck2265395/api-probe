import { initializeDatabase, validateDatabaseName } from '../../src/database/init-database';

function createDependencies(databaseExists: boolean) {
  const client = {
    connect: jest.fn().mockResolvedValue(undefined),
    query: jest.fn()
      .mockResolvedValueOnce({ rowCount: databaseExists ? 1 : 0 })
      .mockResolvedValue({ rowCount: 0 }),
    end: jest.fn().mockResolvedValue(undefined),
  };
  const dataSource = {
    isInitialized: false,
    initialize: jest.fn().mockImplementation(async function (this: { isInitialized: boolean }) { this.isInitialized = true; }),
    runMigrations: jest.fn().mockResolvedValue([]),
    destroy: jest.fn().mockImplementation(async function (this: { isInitialized: boolean }) { this.isInitialized = false; }),
  };

  return {
    client,
    dataSource,
    dependencies: {
      env: {
        PG_HOST: '127.0.0.1',
        PG_PORT: '5432',
        PG_DATABASE: 'api-probe',
        PG_USERNAME: 'postgres',
        PG_PASSWORD: 'secret',
      },
      createClient: jest.fn(() => client),
      dataSource,
    },
  };
}

describe('database initializer', () => {
  it('accepts safe database names and rejects identifiers that could alter SQL', () => {
    expect(validateDatabaseName('api-probe')).toBe('api-probe');
    expect(() => validateDatabaseName('api_probe_test')).not.toThrow();
    expect(() => validateDatabaseName('api-probe"; DROP DATABASE postgres;--')).toThrow('Invalid PostgreSQL database name');
  });

  it('creates a missing database before running migrations', async () => {
    const { client, dataSource, dependencies } = createDependencies(false);

    await initializeDatabase(dependencies);

    expect(client.query).toHaveBeenNthCalledWith(1, 'SELECT 1 FROM pg_database WHERE datname = $1', ['api-probe']);
    expect(client.query).toHaveBeenNthCalledWith(2, 'CREATE DATABASE "api-probe"');
    expect(dataSource.runMigrations).toHaveBeenCalledTimes(1);
    expect(client.end).toHaveBeenCalledTimes(1);
    expect(dataSource.destroy).toHaveBeenCalledTimes(1);
  });

  it('does not recreate an existing database', async () => {
    const { client, dataSource, dependencies } = createDependencies(true);

    await initializeDatabase(dependencies);

    expect(client.query).toHaveBeenCalledTimes(1);
    expect(dataSource.runMigrations).toHaveBeenCalledTimes(1);
  });
});
