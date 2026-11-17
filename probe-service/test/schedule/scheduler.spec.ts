import { SchedulerService } from '../../src/schedule/scheduler.service';

describe('SchedulerService', () => {
  it('triggers a missed schedule once and advances from now instead of replaying intervals', async () => {
    const updates: Record<string, unknown>[] = [];
    const repository = {
      find: async () => [{ id: 'schedule-1', intervalMs: 60000, nextRunAt: new Date('2026-11-16T00:00:00Z') }],
      update: async (_id: string, value: Record<string, unknown>) => { updates.push(value); },
    };
    const triggered: string[] = [];
    const service = new SchedulerService(repository as never, {
      trigger: async (id: string) => { triggered.push(id); return { status: 'QUEUED' }; },
    } as never);
    const now = new Date('2026-11-17T00:00:00Z');

    await service.processDue(now);

    expect(triggered).toEqual(['schedule-1']);
    expect(updates).toEqual([{ nextRunAt: new Date('2026-11-17T00:01:00Z') }]);
  });
});
