import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RunModel } from '../run/run.model';
import { ScheduleModel } from '../schedule/schedule.model';
import { AuthModule } from '../auth/auth.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';
import { ScenarioModel } from '../scenario/scenario.model';
import { EnvironmentModel } from '../platform/environment.model';
import { ScheduleHealthModel } from '../notification/schedule-health.model';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([RunModel, ScheduleModel, ScenarioVersionModel, ScenarioModel, EnvironmentModel, ScheduleHealthModel])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
