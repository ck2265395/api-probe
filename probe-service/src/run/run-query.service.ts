import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { RunModel, RunStatus } from './run.model';
import { RunContextModel } from './run-context.model';
import { NotificationModel } from '../notification/notification.model';
import { ScheduleHealthModel } from '../notification/schedule-health.model';

@Injectable()
export class RunQueryService {
  constructor(
    @InjectRepository(RunModel) private readonly runs: Repository<RunModel>,
    @InjectRepository(RunContextModel) private readonly contexts: Repository<RunContextModel>,
    @InjectRepository(NotificationModel) private readonly notifications: Repository<NotificationModel>,
  ) {}

  async list(page = 1, pageSize = 20, status?: RunStatus, scheduleId?: string) {
    const where: FindOptionsWhere<RunModel> = {};
    if (status) where.status = status;
    if (scheduleId) where.scheduleId = scheduleId;
    const [list, total] = await this.runs.findAndCount({
      where,
      relations: { steps: true },
      order: { startedAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: Math.min(pageSize, 100),
    });
    return { total, list };
  }

  detail(id: string) {
    return this.runs.findOneOrFail({ where: { id }, relations: { steps: true }, order: { steps: { createdAt: 'ASC' } } });
  }

  async remove(id: string): Promise<void> {
    await this.removeMany([id]);
  }

  async removeMany(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids.filter(Boolean))];
    if (!uniqueIds.length) return;
    await this.runs.manager.transaction(async (manager) => {
      await manager.createQueryBuilder().delete().from(NotificationModel).where('run_id IN (:...ids)', { ids: uniqueIds }).execute();
      await manager.createQueryBuilder().delete().from(RunContextModel).where('run_id IN (:...ids)', { ids: uniqueIds }).execute();
      await manager.createQueryBuilder().update(ScheduleHealthModel).set({ lastRunId: null }).where('last_run_id IN (:...ids)', { ids: uniqueIds }).execute();
      await manager.createQueryBuilder().delete().from(RunModel).where('id IN (:...ids)', { ids: uniqueIds }).execute();
    });
  }
}
