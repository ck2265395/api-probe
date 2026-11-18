import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RunModel } from '../run/run.model';
import { ScheduleModel } from '../schedule/schedule.model';
import { AuthModule } from '../auth/auth.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([RunModel, ScheduleModel])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
