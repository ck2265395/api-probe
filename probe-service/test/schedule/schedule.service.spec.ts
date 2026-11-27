import { ScheduleService } from '../../src/schedule/schedule.service';

describe('ScheduleService', () => {
  it('creates and queues one run only when the schedule lease is acquired', async () => {
    const queued: string[] = [];
    const schedules = { findOneByOrFail: async () => ({ id: 'schedule-1', enabled: true, scenarioVersionId: 'version-2' }) };
    const runs = {
      create: (value: Record<string, unknown>) => value,
      save: async (value: Record<string, unknown>) => ({ id: 'run-1', ...value }),
    };
    const queue = { add: async (runId: string) => { queued.push(runId); } };
    const service = new ScheduleService(schedules as never, runs as never, { acquire: async () => 'lease-1' } as never, queue as never);

    const result = await service.trigger('schedule-1', 'SCHEDULED');

    expect(result).toEqual({ status: 'QUEUED', runId: 'run-1' });
    expect(queued).toEqual(['run-1']);
  });

  it('skips a concurrent trigger without creating another run', async () => {
    const service = new ScheduleService({} as never, {} as never, { acquire: async () => null } as never, {} as never);
    expect(await service.trigger('schedule-1', 'MANUAL')).toEqual({ status: 'SKIPPED', reason: '已有任务正在执行' });
  });

  it('allows a manual one-off run while the schedule is paused', async () => {
    const queued: string[] = [];
    const schedules = { findOneByOrFail: async () => ({ id: 'schedule-1', enabled: false, scenarioVersionId: 'version-2' }) };
    const runs = { create: (value: Record<string, unknown>) => value, save: async (value: Record<string, unknown>) => ({ id: 'run-1', ...value }) };
    const queue = { add: async (runId: string) => { queued.push(runId); } };
    const service = new ScheduleService(schedules as never, runs as never, { acquire: async () => 'lease-1', release: async () => undefined } as never, queue as never);

    expect(await service.trigger('schedule-1', 'MANUAL')).toEqual({ status: 'QUEUED', runId: 'run-1' });
    expect(queued).toEqual(['run-1']);
  });

  it('pauses future work, removes queued jobs, and marks safe cancellation', async () => {
    const updates: unknown[] = [];
    const removed: string[] = [];
    const schedules = { update: async (id: string, value: unknown) => { updates.push({ id, value }); } };
    const queue = { removeBySchedule: async (id: string) => { removed.push(id); } };
    const service = new ScheduleService(schedules as never, {} as never, {} as never, queue as never);

    await service.pause('schedule-1');
    await service.safeCancel('schedule-1');

    expect(removed).toEqual(['schedule-1']);
    expect(updates).toEqual([
      { id: 'schedule-1', value: { enabled: false } },
      { id: 'schedule-1', value: { cancelRequested: true } },
    ]);
  });
});
