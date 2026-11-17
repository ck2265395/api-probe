import { Injectable } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { ScheduleService } from './schedule.service';
import { ScheduleModel } from './schedule.model';

@Injectable()
export class SchedulerService {
  constructor(
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
    private readonly service: ScheduleService,
  ) {}

  @Interval(10000)
  async tick(): Promise<void> {
    await this.processDue(new Date());
  }

  async processDue(now: Date): Promise<void> {
    const due = await this.schedules.find({
      where: { enabled: true, nextRunAt: LessThanOrEqual(now) },
      order: { nextRunAt: 'ASC' },
    });
    for (const schedule of due) {
      await this.service.trigger(schedule.id, 'SCHEDULED');
      await this.schedules.update(schedule.id, { nextRunAt: new Date(now.getTime() + schedule.intervalMs) });
    }
  }
}
