const originalEnv = process.env;

describe('probe data source', () => {
  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv, DATABASE_URL: '', PG_DATABASE: 'api-probe' };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('registers the shared entities and initial migration without automatic execution', async () => {
    const [{ default: dataSource }, { probeEntities }, { InitialProbeSchema1763942400000 }] = await Promise.all([
      import('../../src/database/data-source'),
      import('../../src/database/entities'),
      import('../../src/database/migrations/1763942400000-InitialProbeSchema'),
    ]);

    expect(dataSource.options.entities).toEqual(probeEntities);
    expect(dataSource.options.migrations).toContain(InitialProbeSchema1763942400000);
    expect(dataSource.options.migrationsRun).toBe(false);
    expect(dataSource.options.synchronize).toBe(false);
  });
});
