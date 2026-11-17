import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import Redis from 'ioredis';

const RELEASE_SCRIPT = `
if redis.call('get', KEYS[1]) == ARGV[1] then
  return redis.call('del', KEYS[1])
end
return 0
`;

@Injectable()
export class RunLockService {
  constructor(private readonly redis: Redis) {}

  async acquire(scheduleId: string, ttlMs: number): Promise<string | null> {
    const token = randomUUID();
    const acquired = await this.redis.set(this.key(scheduleId), token, 'PX', ttlMs, 'NX');
    return acquired === 'OK' ? token : null;
  }

  async release(scheduleId: string, token: string): Promise<boolean> {
    return (await this.redis.eval(RELEASE_SCRIPT, 1, this.key(scheduleId), token)) === 1;
  }

  private key(scheduleId: string): string {
    return `probe:schedule-lock:${scheduleId}`;
  }
}
