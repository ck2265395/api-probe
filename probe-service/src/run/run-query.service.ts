import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, In, Repository } from 'typeorm';
import { RunModel, RunStatus } from './run.model';
import { RunContextModel } from './run-context.model';
import { NotificationModel } from '../notification/notification.model';
import { ScheduleHealthModel } from '../notification/schedule-health.model';
import { ScheduleModel } from '../schedule/schedule.model';
import { ScenarioModel } from '../scenario/scenario.model';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';

@Injectable()
export class RunQueryService {
  constructor(
    @InjectRepository(RunModel) private readonly runs: Repository<RunModel>,
    @InjectRepository(RunContextModel) private readonly contexts: Repository<RunContextModel>,
    @InjectRepository(NotificationModel) private readonly notifications: Repository<NotificationModel>,
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
    @InjectRepository(ScenarioVersionModel) private readonly versions: Repository<ScenarioVersionModel>,
    @InjectRepository(ScenarioModel) private readonly scenarios: Repository<ScenarioModel>,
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
    const scheduleIds = [...new Set(list.map((run) => run.scheduleId).filter((id): id is string => Boolean(id)))];
    const versionIds = [...new Set(list.map((run) => run.scenarioVersionId).filter(Boolean))];
    const schedules = scheduleIds.length ? await this.schedules.find({ where: { id: In(scheduleIds) } }) : [];
    const versions = versionIds.length ? await this.versions.find({ where: { id: In(versionIds) } }) : [];
    const scenarioIds = [...new Set(versions.map((version) => version.scenarioId))];
    const scenarios = scenarioIds.length ? await this.scenarios.find({ where: { id: In(scenarioIds) } }) : [];
    const scheduleMap = new Map(schedules.map((schedule) => [schedule.id, schedule]));
    const versionMap = new Map(versions.map((version) => [version.id, version]));
    const scenarioMap = new Map(scenarios.map((scenario) => [scenario.id, scenario]));
    const enriched = list.map((run) => {
      const version = versionMap.get(run.scenarioVersionId);
      const scenario = version ? scenarioMap.get(version.scenarioId) : undefined;
      return { ...run, scheduleName: run.scheduleId ? scheduleMap.get(run.scheduleId)?.name : undefined, scenarioName: scenario?.name, scenarioVersion: version?.version };
    });
    return { total, list: enriched };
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
