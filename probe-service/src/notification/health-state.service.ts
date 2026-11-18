import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RunStatus } from '../run/run.model';
import { NotificationModel } from './notification.model';
import { HealthRunResult, WebhookEventType } from './notification.types';
import { ScheduleHealthModel } from './schedule-health.model';

@Injectable()
export class HealthStateService {
  constructor(
    @InjectRepository(ScheduleHealthModel) private readonly health: Repository<ScheduleHealthModel>,
    @InjectRepository(NotificationModel) private readonly notifications: Repository<NotificationModel>,
  ) {}

  async record(run: HealthRunResult) {
    if (!run.scheduleId || run.triggerType === 'MANUAL') return;
    const state = await this.health.findOne({ where: { scheduleId: run.scheduleId } }) || this.health.create({
      scheduleId: run.scheduleId, consecutiveFailures: 0, alerted: false, cleanupAlerted: false, lastRunId: null,
    });

    if (run.status === RunStatus.SUCCESS) {
      if (state.alerted) await this.createEvent(run, 'RECOVERY');
      if (state.cleanupAlerted) await this.createEvent(run, 'CLEANUP_RECOVERY');
      state.consecutiveFailures = 0;
      state.alerted = false;
      state.cleanupAlerted = false;
    } else if (run.status === RunStatus.CLEANUP_FAILED) {
      state.consecutiveFailures += 1;
      if (!state.cleanupAlerted) await this.createEvent(run, 'CLEANUP_FAILURE');
      state.cleanupAlerted = true;
    } else if ([RunStatus.FAILED, RunStatus.TIMED_OUT].includes(run.status as RunStatus)) {
      state.consecutiveFailures += 1;
      if (!state.alerted && state.consecutiveFailures >= run.failureThreshold) {
        await this.createEvent(run, 'FAILURE');
        state.alerted = true;
      }
    }
    state.lastRunId = run.id;
    state.updatedAt = new Date();
    await this.health.save(state);
  }

  private async createEvent(run: HealthRunResult, eventType: WebhookEventType) {
    await this.notifications.save(this.notifications.create({
      scheduleId: run.scheduleId!, runId: run.id, eventType, status: 'PENDING', attempts: 0,
      payload: { version: '1', event: eventType, scheduleId: run.scheduleId, runId: run.id, occurredAt: new Date().toISOString() },
    }));
  }
}
