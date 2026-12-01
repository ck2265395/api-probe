import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RunModel, RunStatus } from '../run/run.model';
import { RunLockService } from './run-lock.service';
import { RunQueueService } from './run-queue.service';
import { ScheduleModel } from './schedule.model';
import { ScenarioModel } from '../scenario/scenario.model';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
    @InjectRepository(RunModel) private readonly runs: Repository<RunModel>,
    @InjectRepository(ScenarioModel) private readonly scenarios: Repository<ScenarioModel>,
    @InjectRepository(ScenarioVersionModel) private readonly versions: Repository<ScenarioVersionModel>,
    private readonly locks: RunLockService,
    private readonly queue: RunQueueService,
  ) {}

  async list() {
    const schedules = await this.schedules.find({ order: { name: 'ASC', id: 'ASC' } });
    const versionIds = [...new Set(schedules.map((item) => item.scenarioVersionId))];
    const versions = versionIds.length ? await this.versions.find({ where: { id: In(versionIds) } }) : [];
    const scenarioIds = [...new Set(versions.map((item) => item.scenarioId))];
    const scenarios = scenarioIds.length ? await this.scenarios.find({ where: { id: In(scenarioIds) } }) : [];
    const versionMap = new Map(versions.map((item) => [item.id, item]));
    const scenarioMap = new Map(scenarios.map((item) => [item.id, item]));
    return schedules.map((schedule) => {
      const version = versionMap.get(schedule.scenarioVersionId);
      const scenario = version ? scenarioMap.get(version.scenarioId) : undefined;
      return {
        ...schedule,
        scenarioName: scenario?.name,
        scenarioVersion: version?.version,
      };
    });
  }

  create(input: Partial<ScheduleModel>) {
    return this.schedules.save(this.schedules.create({
      name: input.name?.trim() || '未命名调度',
      scenarioVersionId: input.scenarioVersionId!,
      environmentId: input.environmentId!,
      cronExpression: input.cronExpression || null,
      intervalMs: input.intervalMs || 600000,
      nextRunAt: input.nextRunAt ? new Date(input.nextRunAt) : new Date(Date.now() + (input.intervalMs || 600000)),
      timezone: input.timezone || 'Asia/Shanghai',
      failureThreshold: input.failureThreshold || 3,
      webhookChannelIds: input.webhookChannelIds || [],
      enabled: true,
      cancelRequested: false,
    }));
  }

  async update(id: string, input: Partial<ScheduleModel>) {
    const schedule = await this.schedules.findOneByOrFail({ id });
    if (input.name !== undefined) schedule.name = input.name.trim() || '未命名调度';
    if (input.scenarioVersionId) schedule.scenarioVersionId = input.scenarioVersionId;
    if (input.environmentId) schedule.environmentId = input.environmentId;
    if (input.intervalMs) { schedule.intervalMs = input.intervalMs; schedule.nextRunAt = new Date(Date.now() + input.intervalMs); }
    if (input.failureThreshold) schedule.failureThreshold = input.failureThreshold;
    if (input.webhookChannelIds) schedule.webhookChannelIds = input.webhookChannelIds;
    return this.schedules.save(schedule);
  }

  async remove(id: string): Promise<void> {
    await this.schedules.manager.transaction(async (manager) => {
      await manager.createQueryBuilder().update(RunModel).set({ scheduleId: null }).where('schedule_id = :id', { id }).execute();
      await manager.createQueryBuilder().delete().from(ScheduleModel).where('id = :id', { id }).execute();
    });
  }

  async trigger(scheduleId: string, triggerType: 'SCHEDULED' | 'MANUAL') {
    const lease = await this.locks.acquire(scheduleId, 15 * 60 * 1000);
    if (!lease) return { status: 'SKIPPED' as const, reason: '已有任务正在执行' };
    const schedule = await this.schedules.findOneByOrFail({ id: scheduleId });
    if (!schedule.enabled && triggerType === 'SCHEDULED') {
      await this.locks.release(scheduleId, lease);
      return { status: 'SKIPPED' as const, reason: '调度已暂停' };
    }
    const run = await this.runs.save(this.runs.create({
      scheduleId,
      scenarioVersionId: schedule.scenarioVersionId,
      status: RunStatus.PENDING,
      triggerType,
      lockToken: lease,
    }));
    await this.queue.add(run.id, scheduleId);
    return { status: 'QUEUED' as const, runId: run.id };
  }

  async pause(id: string): Promise<void> {
    await this.schedules.update(id, { enabled: false });
    await this.queue.removeBySchedule(id);
  }

  async safeCancel(id: string): Promise<void> {
    await this.schedules.update(id, { cancelRequested: true });
  }

  async resume(id: string): Promise<void> {
    await this.schedules.update(id, { enabled: true, cancelRequested: false, nextRunAt: new Date() });
  }

}
