import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThanOrEqual, Repository } from 'typeorm';
import { RunModel, RunStatus } from '../run/run.model';
import { ScheduleModel } from '../schedule/schedule.model';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';
import { ScenarioModel } from '../scenario/scenario.model';
import { EnvironmentModel } from '../platform/environment.model';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(RunModel) private readonly runs: Repository<RunModel>,
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
    @InjectRepository(ScenarioVersionModel) private readonly versions: Repository<ScenarioVersionModel>,
    @InjectRepository(ScenarioModel) private readonly scenarios: Repository<ScenarioModel>,
    @InjectRepository(EnvironmentModel) private readonly environments: Repository<EnvironmentModel>,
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
    const versionIds = recent.map((run) => run.scenarioVersionId);
    const scheduleIds = recent.map((run) => run.scheduleId).filter((id): id is string => Boolean(id));
    const [versions, schedules] = await Promise.all([
      versionIds.length ? this.versions.find({ where: { id: In(versionIds) } }) : [],
      scheduleIds.length ? this.schedules.find({ where: { id: In(scheduleIds) } }) : [],
    ]);
    const scenarioIds = versions.map((version) => version.scenarioId);
    const environmentIds = schedules.map((schedule) => schedule.environmentId);
    const [scenarios, environments] = await Promise.all([
      scenarioIds.length ? this.scenarios.find({ where: { id: In(scenarioIds) } }) : [],
      environmentIds.length ? this.environments.find({ where: { id: In(environmentIds) } }) : [],
    ]);
    const scenarioMap = new Map(scenarios.map((item) => [item.id, item.name]));
    const versionMap = new Map(versions.map((item) => [item.id, scenarioMap.get(item.scenarioId) || `版本 v${item.version}`]));
    const environmentMap = new Map(environments.map((item) => [item.id, item.name]));
    const scheduleMap = new Map(schedules.map((item) => [item.id, environmentMap.get(item.environmentId) || '未知环境']));
    const recentReadable = recent.map((run) => ({ ...run, scenarioName: versionMap.get(run.scenarioVersionId) || '未知场景', environmentName: run.scheduleId ? (scheduleMap.get(run.scheduleId) || '未知环境') : '手动运行' }));
    return { scheduleTotal, enabledSchedules, runTotal, success, failed, cleanupFailed, successRate: runTotal ? Math.round(success / runTotal * 10000) / 100 : 0, recent: recentReadable };
  }
}
