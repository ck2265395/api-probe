import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThan, MoreThanOrEqual, Repository } from 'typeorm';
import { RunModel, RunStatus } from '../run/run.model';
import { ScheduleModel } from '../schedule/schedule.model';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';
import { ScenarioModel } from '../scenario/scenario.model';
import { EnvironmentModel } from '../platform/environment.model';
import { ScheduleHealthModel } from '../notification/schedule-health.model';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(RunModel) private readonly runs: Repository<RunModel>,
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
    @InjectRepository(ScenarioVersionModel) private readonly versions: Repository<ScenarioVersionModel>,
    @InjectRepository(ScenarioModel) private readonly scenarios: Repository<ScenarioModel>,
    @InjectRepository(EnvironmentModel) private readonly environments: Repository<EnvironmentModel>,
    @InjectRepository(ScheduleHealthModel) private readonly health: Repository<ScheduleHealthModel>,
  ) {}

  async summary() {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [scheduleTotal, enabledSchedules, runTotal, success, failed, cleanupFailed, alertingSchedules, recent, recentFailures, attentionHealth] = await Promise.all([
      this.schedules.count(),
      this.schedules.countBy({ enabled: true }),
      this.runs.countBy({ startedAt: MoreThanOrEqual(since) }),
      this.runs.countBy({ status: RunStatus.SUCCESS, startedAt: MoreThanOrEqual(since) }),
      this.runs.countBy({ status: RunStatus.FAILED, startedAt: MoreThanOrEqual(since) }),
      this.runs.countBy({ status: RunStatus.CLEANUP_FAILED, startedAt: MoreThanOrEqual(since) }),
      this.health.count({ where: [{ alerted: true }, { cleanupAlerted: true }] }),
      this.runs.find({ order: { startedAt: 'DESC' }, take: 10 }),
      this.runs.find({ where: { status: In([RunStatus.FAILED, RunStatus.CLEANUP_FAILED]) }, order: { startedAt: 'DESC' }, take: 10 }),
      this.health.find({ where: { consecutiveFailures: MoreThan(0) }, order: { consecutiveFailures: 'DESC' }, take: 10 }),
    ]);
    const [recentReadable, recentFailuresReadable] = await Promise.all([this.decorateRuns(recent), this.decorateRuns(recentFailures)]);
    const attention = this.decorateAttention(attentionHealth, await this.loadScheduleMaps(attentionHealth.map((row) => row.scheduleId)));
    return {
      scheduleTotal,
      enabledSchedules,
      runTotal,
      success,
      failed,
      cleanupFailed,
      successRate: runTotal ? Math.round((success / runTotal) * 10000) / 100 : 0,
      alertingSchedules,
      recent: recentReadable,
      recentFailures: recentFailuresReadable,
      attention,
    };
  }

  private async decorateRuns(runs: RunModel[]) {
    const maps = await this.loadRunMaps(runs);
    return runs.map((run) => ({
      ...run,
      scenarioName: maps.versionMap.get(run.scenarioVersionId) || '未知场景',
      environmentName: run.scheduleId ? (maps.scheduleEnvMap.get(run.scheduleId) || '未知环境') : '手动运行',
    }));
  }

  private async loadRunMaps(runs: RunModel[]) {
    const versionIds = [...new Set(runs.map((run) => run.scenarioVersionId))];
    const scheduleIds = [...new Set(runs.map((run) => run.scheduleId).filter((id): id is string => Boolean(id)))];
    const [versions, schedules] = await Promise.all([
      versionIds.length ? this.versions.find({ where: { id: In(versionIds) } }) : [],
      scheduleIds.length ? this.schedules.find({ where: { id: In(scheduleIds) } }) : [],
    ]);
    const scenarioIds = [...new Set(versions.map((version) => version.scenarioId))];
    const environmentIds = [...new Set(schedules.map((schedule) => schedule.environmentId))];
    const [scenarios, environments] = await Promise.all([
      scenarioIds.length ? this.scenarios.find({ where: { id: In(scenarioIds) } }) : [],
      environmentIds.length ? this.environments.find({ where: { id: In(environmentIds) } }) : [],
    ]);
    const scenarioMap = new Map(scenarios.map((item) => [item.id, item.name]));
    const environmentMap = new Map(environments.map((item) => [item.id, item.name]));
    return {
      versionMap: new Map(versions.map((item) => [item.id, scenarioMap.get(item.scenarioId) || `版本 v${item.version}`])),
      scheduleEnvMap: new Map(schedules.map((item) => [item.id, environmentMap.get(item.environmentId) || '未知环境'])),
    };
  }

  private async loadScheduleMaps(scheduleIds: string[]) {
    const ids = [...new Set(scheduleIds)];
    const schedules = ids.length ? await this.schedules.find({ where: { id: In(ids) } }) : [];
    const versionIds = [...new Set(schedules.map((item) => item.scenarioVersionId))];
    const versions = versionIds.length ? await this.versions.find({ where: { id: In(versionIds) } }) : [];
    const scenarioIds = [...new Set(versions.map((version) => version.scenarioId))];
    const scenarios = scenarioIds.length ? await this.scenarios.find({ where: { id: In(scenarioIds) } }) : [];
    const environmentIds = [...new Set(schedules.map((item) => item.environmentId))];
    const environments = environmentIds.length ? await this.environments.find({ where: { id: In(environmentIds) } }) : [];
    return {
      scheduleMap: new Map(schedules.map((item) => [item.id, item])),
      versionMap: new Map(versions.map((item) => [item.id, item])),
      scenarioMap: new Map(scenarios.map((item) => [item.id, item.name])),
      environmentMap: new Map(environments.map((item) => [item.id, item.name])),
    };
  }

  private decorateAttention(rows: ScheduleHealthModel[], maps: Awaited<ReturnType<DashboardService['loadScheduleMaps']>>) {
    return rows.map((row) => {
      const schedule = maps.scheduleMap.get(row.scheduleId);
      const version = schedule ? maps.versionMap.get(schedule.scenarioVersionId) : undefined;
      return {
        scheduleId: row.scheduleId,
        scheduleName: schedule?.name || '未知调度',
        scenarioName: version ? maps.scenarioMap.get(version.scenarioId) : undefined,
        scenarioVersion: version?.version,
        environmentName: schedule ? maps.environmentMap.get(schedule.environmentId) : undefined,
        consecutiveFailures: row.consecutiveFailures,
        alerted: row.alerted,
        cleanupAlerted: row.cleanupAlerted,
        updatedAt: row.updatedAt,
      };
    });
  }
}
