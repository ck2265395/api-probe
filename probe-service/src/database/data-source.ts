import { DataSource } from 'typeorm';
import { resolveDatabaseConfig } from '../config/database-config';
import { loadEnvironmentFiles } from '../config/load-env';
import { probeEntities } from './entities';
import { InitialProbeSchema1763942400000 } from './migrations/1763942400000-InitialProbeSchema';
import { AddScenarioSourceMetadata1795651200000 } from './migrations/1795651200000-AddScenarioSourceMetadata';

loadEnvironmentFiles();

const databaseConfig = resolveDatabaseConfig();
if (!databaseConfig) throw new Error('PostgreSQL is not configured. Set DATABASE_URL or PG_DATABASE.');

const dataSource = new DataSource({
  ...databaseConfig,
  entities: probeEntities,
  migrations: [InitialProbeSchema1763942400000, AddScenarioSourceMetadata1795651200000],
  migrationsRun: false,
  synchronize: false,
});

export default dataSource;
