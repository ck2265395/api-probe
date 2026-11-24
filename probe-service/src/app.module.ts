import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { resolveDatabaseConfig } from './config/database-config';
import { AuthModule } from './auth/auth.module';
import { EditorTestModule } from './executor/editor-test.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { NotificationModule } from './notification/notification.module';
import { NotificationModel } from './notification/notification.model';
import { ScheduleHealthModel } from './notification/schedule-health.model';
import { WebhookChannelModel } from './notification/webhook-channel.model';
import { EnvironmentModel } from './platform/environment.model';
import { PlatformModel } from './platform/platform.model';
import { PlatformModule } from './platform/platform.module';
import { ScenarioModule } from './scenario/scenario.module';
import { ScenarioModel } from './scenario/scenario.model';
import { ScenarioVersionModel } from './scenario/scenario-version.model';
import { RunModule } from './run/run.module';
import { RunContextModel } from './run/run-context.model';
import { RunModel } from './run/run.model';
import { StepRunModel } from './run/step-run.model';
import { ScheduleModule } from './schedule/schedule.module';
import { ScheduleModel } from './schedule/schedule.model';

const databaseConfig = resolveDatabaseConfig();
const databaseImports = databaseConfig
  ? [
      TypeOrmModule.forRoot({
        ...databaseConfig,
        entities: [PlatformModel, EnvironmentModel, WebhookChannelModel, NotificationModel, ScheduleHealthModel, ScenarioModel, ScenarioVersionModel, RunModel, StepRunModel, RunContextModel, ScheduleModel],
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
