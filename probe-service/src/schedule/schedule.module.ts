import { Module } from '@nestjs/common';
import { ScheduleModule as NestScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { RunModel } from '../run/run.model';
import { BullRunQueueService, RUN_QUEUE } from './bull-run-queue.service';
import { RunLockService } from './run-lock.service';
import { RunQueueService } from './run-queue.service';
import { ScheduleController } from './schedule.controller';
import { ScheduleModel } from './schedule.model';
import { ScheduleService } from './schedule.service';
import { SchedulerService } from './scheduler.service';

@Module({
  imports: [NestScheduleModule.forRoot(), TypeOrmModule.forFeature([ScheduleModel, RunModel])],
  controllers: [ScheduleController],
  providers: [
    { provide: Redis, useFactory: () => new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379', { maxRetriesPerRequest: null }) },
    { provide: RUN_QUEUE, useFactory: () => new Queue('probe-runs', { connection: { url: process.env.REDIS_URL || 'redis://127.0.0.1:6379' } }) },
    { provide: RunQueueService, useClass: BullRunQueueService },
    RunLockService, ScheduleService, SchedulerService,
  ],
  exports: [ScheduleService, RunLockService, RunQueueService],
})
export class ScheduleModule {}
