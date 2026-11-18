import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { RunModel, RunStatus } from '../run/run.model';
import { ScheduleModel } from '../schedule/schedule.model';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(RunModel) private readonly runs: Repository<RunModel>,
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
  ) {}

  async summary() {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [scheduleTotal, enabledSchedules, runTotal, success, failed, cleanupFailed, recent] = await Promise.all([
      this.schedules.count(), this.schedules.countBy({ enabled: true }), this.runs.countBy({ startedAt: MoreThanOrEqual(since) }),
      this.runs.countBy({ status: RunStatus.SUCCESS, startedAt: MoreThanOrEqual(since) }),
      this.runs.countBy({ status: RunStatus.FAILED, startedAt: MoreThanOrEqual(since) }),
      this.runs.countBy({ status: RunStatus.CLEANUP_FAILED, startedAt: MoreThanOrEqual(since) }),
      this.runs.find({ order: { startedAt: 'DESC' }, take: 10 }),
    ]);
    return { scheduleTotal, enabledSchedules, runTotal, success, failed, cleanupFailed, successRate: runTotal ? Math.round(success / runTotal * 10000) / 100 : 0, recent };
  }
}
