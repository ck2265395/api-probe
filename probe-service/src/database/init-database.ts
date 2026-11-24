import { DataSource } from 'typeorm';
import { resolveDatabaseConfig } from '../config/database-config';
import { loadEnvironmentFiles } from '../config/load-env';

interface MaintenanceClient {
  connect(): Promise<void>;
  query(query: string, parameters?: unknown[]): Promise<{ rowCount: number | null }>;
  end(): Promise<void>;
}

interface ClientConfig {
  connectionString?: string;
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  database?: string;
}

const { Client } = require('pg') as { Client: new (config: ClientConfig) => MaintenanceClient };

interface DatabaseInitializerDependencies {
  env?: NodeJS.ProcessEnv;
  createClient?: (config: ClientConfig) => MaintenanceClient;
  dataSource?: Pick<DataSource, 'isInitialized' | 'initialize' | 'runMigrations' | 'destroy'>;
}

export function validateDatabaseName(name: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new Error(`Invalid PostgreSQL database name: ${name}`);
  return name;
}

function targetDatabase(config: NonNullable<ReturnType<typeof resolveDatabaseConfig>>): string {
  if (config.url) return validateDatabaseName(decodeURIComponent(new URL(config.url).pathname.slice(1)));
  return validateDatabaseName(String(config.database));
}

function maintenanceConfig(config: NonNullable<ReturnType<typeof resolveDatabaseConfig>>): ClientConfig {
  if (config.url) {
    const url = new URL(config.url);
    url.pathname = '/postgres';
    return { connectionString: url.toString() };
  }
  return {
    host: config.host,
    port: config.port,
    user: config.username,
    password: typeof config.password === 'string' ? config.password : undefined,
    database: 'postgres',
  };
}

export async function initializeDatabase(dependencies: DatabaseInitializerDependencies = {}): Promise<void> {
  const env = dependencies.env || process.env;
  if (!dependencies.env) loadEnvironmentFiles({ target: env });
  const config = resolveDatabaseConfig(env);
  if (!config) throw new Error('PostgreSQL is not configured. Set DATABASE_URL or PG_DATABASE.');

  const database = targetDatabase(config);
  const client = (dependencies.createClient || ((options) => new Client(options)))(maintenanceConfig(config));
  await client.connect();
  try {
    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
    if (!existing.rowCount) await client.query(`CREATE DATABASE "${database}"`);
  } finally {
    await client.end();
  }

  const dataSource = dependencies.dataSource || (await import('./data-source')).default;
  try {
    if (!dataSource.isInitialized) await dataSource.initialize();
    await dataSource.runMigrations();
  } finally {
    if (dataSource.isInitialized) await dataSource.destroy();
  }
}

if (require.main === module) {
  void initializeDatabase().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
