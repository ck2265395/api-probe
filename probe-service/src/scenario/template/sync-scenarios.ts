import { Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { resolve } from 'path';
import { loadConfiguredAppModule } from '../../config/configured-app-module';
import { ScenarioTemplateSyncService } from './scenario-template-sync.service';

interface SyncApplicationContext {
  get(token: typeof ScenarioTemplateSyncService): Pick<ScenarioTemplateSyncService, 'syncDirectory'>;
  close(): Promise<void>;
}

interface SyncScenariosDependencies {
  loadAppModule: () => Promise<Type<unknown>>;
  createApplicationContext: (module: Type<unknown>) => Promise<SyncApplicationContext>;
  log: (message: string) => void;
}

const defaultDependencies: SyncScenariosDependencies = {
  loadAppModule: loadConfiguredAppModule,
  createApplicationContext: (module) => NestFactory.createApplicationContext(module, { logger: ['error', 'warn'] }),
  log: console.log,
};

export function defaultScenarioDirectory(): string {
  return resolve(__dirname, '../../../../scenarios');
}

export async function syncScenarios(
  directory = defaultScenarioDirectory(),
  dependencies: SyncScenariosDependencies = defaultDependencies,
): Promise<void> {
  const AppModule = await dependencies.loadAppModule();
  const app = await dependencies.createApplicationContext(AppModule);
  try {
    const summary = await app.get(ScenarioTemplateSyncService).syncDirectory(directory);
    dependencies.log(`场景同步完成：新增 ${summary.created}，更新 ${summary.updated}，未变化 ${summary.unchanged}`);
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  void syncScenarios(process.argv[2] ? resolve(process.argv[2]) : undefined).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
