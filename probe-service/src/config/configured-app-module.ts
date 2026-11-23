import { Type } from '@nestjs/common';
import { loadEnvironmentFiles } from './load-env';

type AppModuleImporter = () => Promise<{ AppModule: Type<unknown> }>;

export async function loadConfiguredAppModule(
  loadEnvironment = loadEnvironmentFiles,
  importAppModule: AppModuleImporter = () => import('../app.module'),
): Promise<Type<unknown>> {
  loadEnvironment();
  return (await importAppModule()).AppModule;
}
