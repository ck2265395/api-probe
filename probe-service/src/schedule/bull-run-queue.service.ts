import { Inject, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { RunQueueService } from './run-queue.service';

export const RUN_QUEUE = Symbol('RUN_QUEUE');

@Injectable()
export class BullRunQueueService extends RunQueueService {
  constructor(@Inject(RUN_QUEUE) private readonly queue: Queue) { super(); }
  async add(runId: string, scheduleId?: string): Promise<void> {
    await this.queue.add('execute', { runId, scheduleId }, { jobId: runId, removeOnComplete: 1000, removeOnFail: 5000 });
  }
  async removeBySchedule(scheduleId: string): Promise<void> {
    const jobs = await this.queue.getJobs(['waiting', 'delayed', 'prioritized']);
    await Promise.all(jobs.filter((job) => job.data.scheduleId === scheduleId).map((job) => job.remove()));
  }
}
