import { RunLockService } from '../../src/schedule/run-lock.service';

describe('RunLockService', () => {
  it('allows only one lease for the same schedule and releases by owner token', async () => {
    const values = new Map<string, string>();
    const redis = {
      set: async (key: string, value: string, _px: string, _ttl: number, _nx: string) => {
        if (values.has(key)) return null;
        values.set(key, value);
        return 'OK';
      },
      eval: async (_script: string, _keys: number, key: string, token: string) => {
        if (values.get(key) !== token) return 0;
        values.delete(key);
        return 1;
      },
    };
    const service = new RunLockService(redis as never);

    const first = await service.acquire('schedule-1', 60_000);
    const second = await service.acquire('schedule-1', 60_000);
    expect(first).toEqual(expect.any(String));
    expect(second).toBeNull();

    await service.release('schedule-1', 'wrong-owner');
    expect(await service.acquire('schedule-1', 60_000)).toBeNull();
    await service.release('schedule-1', first!);
    expect(await service.acquire('schedule-1', 60_000)).toEqual(expect.any(String));
  });
});
