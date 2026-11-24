import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { resolveDatabaseConfig } from './config/database-config';
import { probeEntities } from './database/entities';
import { AuthModule } from './auth/auth.module';
import { EditorTestModule } from './executor/editor-test.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { NotificationModule } from './notification/notification.module';
import { PlatformModule } from './platform/platform.module';
import { ScenarioModule } from './scenario/scenario.module';
import { RunModule } from './run/run.module';
import { ScheduleModule } from './schedule/schedule.module';

const databaseConfig = resolveDatabaseConfig();
const databaseImports = databaseConfig
  ? [
      TypeOrmModule.forRoot({
        ...databaseConfig,
        entities: probeEntities,
        synchronize: false,
      }),
      PlatformModule,
      NotificationModule,
      ScenarioModule,
      RunModule,
      ScheduleModule,
      DashboardModule,
    ]
  : [];

@Module({ imports: [AuthModule, EditorTestModule, ...databaseImports] })
export class AppModule {}
