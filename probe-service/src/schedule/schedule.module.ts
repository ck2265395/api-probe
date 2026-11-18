import { Module } from '@nestjs/common';
import { ScheduleModule as NestScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { RunModel } from '../run/run.model';
import { RunContextModel } from '../run/run-context.model';
import { RunModule } from '../run/run.module';
import { NotificationModule } from '../notification/notification.module';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';
import { EnvironmentModel } from '../platform/environment.model';
import { CryptoService } from '../common/crypto.service';
import { AuthModule } from '../auth/auth.module';
import { BullRunQueueService, RUN_QUEUE } from './bull-run-queue.service';
import { RunLockService } from './run-lock.service';
import { RunQueueService } from './run-queue.service';
import { ScheduleController } from './schedule.controller';
import { ScheduleModel } from './schedule.model';
import { ScheduleService } from './schedule.service';
import { SchedulerService } from './scheduler.service';
import { RunWorkerService } from './run-worker.service';

@Module({
  imports: [AuthModule, NestScheduleModule.forRoot(), RunModule, NotificationModule, TypeOrmModule.forFeature([ScheduleModel, RunModel, RunContextModel, ScenarioVersionModel, EnvironmentModel])],
  controllers: [ScheduleController],
  providers: [
    { provide: Redis, useFactory: () => new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379', { maxRetriesPerRequest: null }) },
    { provide: RUN_QUEUE, useFactory: () => new Queue('probe-runs', { connection: { url: process.env.REDIS_URL || 'redis://127.0.0.1:6379' } }) },
    { provide: RunQueueService, useClass: BullRunQueueService },
    RunLockService, ScheduleService, SchedulerService, RunWorkerService, CryptoService,
  ],
  exports: [ScheduleService, RunLockService, RunQueueService],
})
export class ScheduleModule {}
