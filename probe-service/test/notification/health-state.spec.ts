import { RunStatus } from '../../src/run/run.model';
import { HealthStateService } from '../../src/notification/health-state.service';

describe('HealthStateService', () => {
  const health = new Map<string, any>();
  const events: any[] = [];
  const healthRepo = {
    findOne: jest.fn(async ({ where: { scheduleId } }) => health.get(scheduleId) || null),
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => { health.set(value.scheduleId, value); return value; }),
  };
  const eventRepo = {
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => { events.push(value); return value; }),
  };
  const service = new HealthStateService(healthRepo as never, eventRepo as never);

  beforeEach(() => { health.clear(); events.length = 0; jest.clearAllMocks(); });

  it('alerts once on the third scheduled failure and recovers on success', async () => {
    for (let index = 0; index < 4; index += 1) {
      await service.record({ id: `run-${index}`, scheduleId: 'schedule-1', triggerType: 'SCHEDULED', status: RunStatus.FAILED, failureThreshold: 3 });
    }
    expect(events.map((event) => event.eventType)).toEqual(['FAILURE']);
    expect(health.get('schedule-1')).toMatchObject({ consecutiveFailures: 4, alerted: true });

    await service.record({ id: 'run-ok', scheduleId: 'schedule-1', triggerType: 'SCHEDULED', status: RunStatus.SUCCESS, failureThreshold: 3 });
    expect(events.map((event) => event.eventType)).toEqual(['FAILURE', 'RECOVERY']);
    expect(health.get('schedule-1')).toMatchObject({ consecutiveFailures: 0, alerted: false });
  });

  it('ignores manual failures but alerts cleanup failures immediately', async () => {
    await service.record({ id: 'manual', scheduleId: 'schedule-1', triggerType: 'MANUAL', status: RunStatus.FAILED, failureThreshold: 3 });
    expect(events).toHaveLength(0);

    await service.record({ id: 'cleanup', scheduleId: 'schedule-1', triggerType: 'SCHEDULED', status: RunStatus.CLEANUP_FAILED, failureThreshold: 3 });
    expect(events.map((event) => event.eventType)).toEqual(['CLEANUP_FAILURE']);
    expect(health.get('schedule-1')).toMatchObject({ consecutiveFailures: 1 });
  });
});
