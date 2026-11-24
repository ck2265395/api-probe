import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export function resolveDatabaseConfig(env: NodeJS.ProcessEnv = process.env): PostgresConnectionOptions | null {
  if (env.DATABASE_URL) return { type: 'postgres', url: env.DATABASE_URL };
  if (!env.PG_DATABASE) return null;

  return {
    type: 'postgres',
    host: env.PG_HOST || '127.0.0.1',
    port: Number(env.PG_PORT || 5432),
    database: env.PG_DATABASE,
    username: env.PG_USERNAME || 'postgres',
    password: env.PG_PASSWORD || '',
  };
}

export function resolveRedisUrl(env: NodeJS.ProcessEnv = process.env): string {
  if (env.REDIS_URL) return env.REDIS_URL;
  const authentication = env.REDIS_PASSWORD ? `:${encodeURIComponent(env.REDIS_PASSWORD)}@` : '';
  return `redis://${authentication}${env.REDIS_HOST || '127.0.0.1'}:${env.REDIS_PORT || '6379'}`;
}
