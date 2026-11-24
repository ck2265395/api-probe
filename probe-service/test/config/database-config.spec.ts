import { resolveDatabaseConfig, resolveRedisUrl } from '../../src/config/database-config';

describe('database configuration', () => {
  it('prefers DATABASE_URL over PG component variables', () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: 'postgresql://url-user:url-pass@db.example:5433/url-db',
      PG_HOST: 'component-host',
      PG_DATABASE: 'component-db',
    });

    expect(config).toEqual({
      type: 'postgres',
      url: 'postgresql://url-user:url-pass@db.example:5433/url-db',
    });
  });

  it('builds connection options from PG component variables', () => {
    const config = resolveDatabaseConfig({
      PG_HOST: '127.0.0.1',
      PG_PORT: '5432',
      PG_DATABASE: 'api-probe',
      PG_USERNAME: 'postgres',
      PG_PASSWORD: 'p@ss:/?#[]',
    });

    expect(config).toEqual({
      type: 'postgres',
      host: '127.0.0.1',
      port: 5432,
      database: 'api-probe',
      username: 'postgres',
      password: 'p@ss:/?#[]',
    });
  });

  it('returns null when no database is configured', () => {
    expect(resolveDatabaseConfig({})).toBeNull();
  });

  it('prefers REDIS_URL and otherwise uses Redis host and port', () => {
    expect(resolveRedisUrl({ REDIS_URL: 'redis://cache.example:6380', REDIS_HOST: 'ignored' }))
      .toBe('redis://cache.example:6380');
    expect(resolveRedisUrl({ REDIS_HOST: '127.0.0.2', REDIS_PORT: '6381' }))
      .toBe('redis://127.0.0.2:6381');
    expect(resolveRedisUrl({})).toBe('redis://127.0.0.1:6379');
  });

  it('encodes REDIS_PASSWORD when building the Redis URL', () => {
    expect(resolveRedisUrl({
      REDIS_HOST: '127.0.0.1',
      REDIS_PORT: '6379',
      REDIS_PASSWORD: 'p@ss:/?#[]',
    })).toBe('redis://:p%40ss%3A%2F%3F%23%5B%5D@127.0.0.1:6379');
  });
});
