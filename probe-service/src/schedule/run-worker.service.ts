import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Job, Worker } from 'bullmq';
import { LessThan, Repository } from 'typeorm';
import { CryptoService } from '../common/crypto.service';
import { resolveRedisUrl } from '../config/database-config';
import { HttpStepExecutor } from '../executor/http-step-executor';
import { ScenarioExecutor } from '../executor/scenario-executor';
import { HealthStateService } from '../notification/health-state.service';
import { EnvironmentModel } from '../platform/environment.model';
import { RunPersistenceService } from '../run/run-persistence.service';
import { RunModel, RunStatus } from '../run/run.model';
import { RunContextModel } from '../run/run-context.model';
import { compileScenario } from '../scenario/compiler/scenario-compiler';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';
import { RunLockService } from './run-lock.service';
import { ScheduleModel } from './schedule.model';

@Injectable()
export class RunWorkerService implements OnModuleInit, OnModuleDestroy {
  private worker?: Worker;
  private recoveryTimer?: NodeJS.Timeout;
  constructor(
    @InjectRepository(RunModel) private readonly runs: Repository<RunModel>,
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
    @InjectRepository(ScenarioVersionModel) private readonly versions: Repository<ScenarioVersionModel>,
    @InjectRepository(EnvironmentModel) private readonly environments: Repository<EnvironmentModel>,
    @InjectRepository(RunContextModel) private readonly contexts: Repository<RunContextModel>,
    private readonly persistence: RunPersistenceService,
    private readonly health: HealthStateService,
    private readonly crypto: CryptoService,
    private readonly locks: RunLockService,
  ) {}

  onModuleInit() {
    this.worker = new Worker('probe-runs', (job) => this.process(job), {
      connection: { url: resolveRedisUrl() },
      concurrency: Number(process.env.PROBE_WORKER_CONCURRENCY || 5),
    });
    this.recoveryTimer = setInterval(() => void this.recoverStaleRuns(), 60000);
    this.recoveryTimer.unref();
  }

  async onModuleDestroy() { if (this.recoveryTimer) clearInterval(this.recoveryTimer); await this.worker?.close(); }

  private async process(job: Job<{ runId: string; scheduleId: string }>) {
    const run = await this.runs.findOneByOrFail({ id: job.data.runId });
    const schedule = await this.schedules.findOneByOrFail({ id: job.data.scheduleId });
    if (schedule.cancelRequested) {
      await this.runs.update(run.id, { status: RunStatus.CANCELLED, finishedAt: new Date() });
      await this.release(run);
      return;
    }
    const [version, environment] = await Promise.all([
      this.versions.findOneByOrFail({ id: run.scenarioVersionId }),
      this.environments.findOneByOrFail({ id: schedule.environmentId }),
    ]);
    await this.runs.update(run.id, { status: RunStatus.RUNNING, startedAt: new Date() });
    try {
      const secrets = Object.fromEntries(Object.entries(environment.encryptedSecrets).map(([key, value]) => [key, this.crypto.decrypt(value)]));
      const names = [...Object.keys(environment.variables), ...Object.keys(secrets), 'baseUrl', 'runId'];
      const compiled = compileScenario(version.definition, environment.type, names);
      const executor = new ScenarioExecutor(new HttpStepExecutor(), this.persistence);
      const result = await executor.execute(run.id, compiled, { baseUrl: environment.baseUrl, runId: run.id, ...environment.variables, ...secrets });
      const status = result.status as RunStatus;
      await this.runs.update(run.id, { status, finishedAt: new Date() });
      await this.health.record({ id: run.id, scheduleId: run.scheduleId, triggerType: run.triggerType, status, failureThreshold: schedule.failureThreshold });
    } catch {
      await this.runs.update(run.id, { status: RunStatus.FAILED, finishedAt: new Date() });
      await this.health.record({ id: run.id, scheduleId: run.scheduleId, triggerType: run.triggerType, status: RunStatus.FAILED, failureThreshold: schedule.failureThreshold });
      throw new Error('拨测场景执行失败');
    } finally {
      await this.release(run);
    }
  }

  private async release(run: RunModel) {
    if (run.scheduleId && run.lockToken) await this.locks.release(run.scheduleId, run.lockToken);
  }

  private async recoverStaleRuns() {
    const stale = await this.runs.find({ where: { status: RunStatus.RUNNING, startedAt: LessThan(new Date(Date.now() - 15 * 60 * 1000)) }, take: 20 });
    for (const run of stale) {
      const contextRecord = await this.contexts.findOneBy({ runId: run.id });
      const schedule = run.scheduleId ? await this.schedules.findOneBy({ id: run.scheduleId }) : null;
      const version = await this.versions.findOneBy({ id: run.scenarioVersionId });
      if (!contextRecord || !version || !schedule) {
        await this.runs.update(run.id, { status: RunStatus.CLEANUP_FAILED, finishedAt: new Date() });
        continue;
      }
      const context = JSON.parse(this.crypto.decrypt(contextRecord.encryptedContext)) as Record<string, unknown>;
      const executor = new HttpStepExecutor(); let cleanupFailed = false;
      const cleanupSteps = version.definition.steps.filter((step) => step.kind === 'CLEANUP' && step.retryableCleanup);
      const createStepIds = new Set(version.definition.steps.filter((step) => step.lifecycle?.action === 'CREATE').map((step) => step.id));
      for (const step of cleanupSteps) {
        const variable = step.path.match(/{{\s*([A-Za-z_][A-Za-z0-9_]*)\s*}}/)?.[1];
        if (!variable || context[variable] === undefined || !step.cleanupForStepId || !createStepIds.has(step.cleanupForStepId)) {
          cleanupFailed = true; continue;
        }
        const result = await executor.execute(step, context).catch(() => null);
        if (!result) { cleanupFailed = true; continue; }
        await this.persistence.saveStep(run.id, { ...result, stepId: step.id });
        cleanupFailed ||= result.status !== 'SUCCESS' && result.response.status !== 404;
      }
      const status = cleanupFailed ? RunStatus.CLEANUP_FAILED : RunStatus.FAILED;
      await this.runs.update(run.id, { status, finishedAt: new Date() });
      await this.health.record({ id: run.id, scheduleId: run.scheduleId, triggerType: run.triggerType, status, failureThreshold: schedule.failureThreshold });
      await this.release(run);
    }
  }
}
