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
  const scheduleRepo = { findOneBy: jest.fn(async () => ({ id: 'schedule-1', name: '测试调度', scenarioVersionId: 'version-1' })) };
  const versionRepo = { findOneBy: jest.fn(async () => ({ id: 'version-1', scenarioId: 'scenario-1', version: 2 })) };
  const scenarioRepo = { findOneBy: jest.fn(async () => ({ id: 'scenario-1', name: '冒烟场景' })) };
  const dispatcher = { dispatch: jest.fn(async () => undefined) };
  const service = new HealthStateService(healthRepo as never, eventRepo as never, scheduleRepo as never, versionRepo as never, scenarioRepo as never, dispatcher as never);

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

  it('alerts manual failures and cleanup failures immediately', async () => {
    await service.record({ id: 'manual', scheduleId: 'schedule-1', triggerType: 'MANUAL', status: RunStatus.FAILED, failureThreshold: 3 });
    expect(events.map((event) => event.eventType)).toEqual(['MANUAL_FAILURE']);
    expect(events[0].payload).toMatchObject({ scheduleName: '测试调度', scenarioName: '冒烟场景', scenarioVersion: 2 });

    await service.record({ id: 'cleanup', scheduleId: 'schedule-1', triggerType: 'SCHEDULED', status: RunStatus.CLEANUP_FAILED, failureThreshold: 3 });
    expect(events.map((event) => event.eventType)).toEqual(['MANUAL_FAILURE', 'CLEANUP_FAILURE']);
    expect(health.get('schedule-1')).toMatchObject({ consecutiveFailures: 1 });
  });
});
