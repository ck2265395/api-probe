import { WebhookDeliveryService } from '../../src/notification/webhook-delivery.service';
import { WebhookSignatureService } from '../../src/notification/webhook-signature.service';

describe('Webhook delivery', () => {
  it('creates a stable HMAC signature', () => {
    const signatures = new WebhookSignatureService();
    expect(signatures.sign('{"event":"FAILURE"}', 'secret')).toBe(signatures.sign('{"event":"FAILURE"}', 'secret'));
    expect(signatures.sign('{"event":"FAILURE"}', 'secret')).toMatch(/^sha256=[a-f0-9]{64}$/);
  });

  it('uses per-channel idempotency and truncates response bodies', async () => {
    const deliveries: any[] = [];
    const deliveryRepo = {
      findOne: jest.fn(async ({ where }) => deliveries.find((item) => item.notificationId === where.notificationId && item.channelId === where.channelId) || null),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => { if (!deliveries.includes(value)) deliveries.push(value); return value; }),
    };
    const http = { post: jest.fn(async (_url: string, _body: string, _config: unknown) => ({ status: 200, data: 'x'.repeat(5000) })) };
    const service = new WebhookDeliveryService(deliveryRepo as never, http as never, new WebhookSignatureService());
    const input = { notificationId: 'notification-1', channel: { id: 'channel-1', url: 'https://example.test/hook', headers: {}, secret: 'secret' }, payload: { event: 'FAILURE' } };

    await service.deliver(input);
    await service.deliver(input);

    expect(http.post).toHaveBeenCalledTimes(1);
    const requestConfig = http.post.mock.calls[0][2] as { headers: Record<string, string> };
    expect(requestConfig.headers['Idempotency-Key']).toBe('notification-1:channel-1');
    expect(deliveries[0]).toMatchObject({ status: 'SUCCESS', responseStatus: 200 });
    expect(deliveries[0].responseBody).toHaveLength(2048);
  });

  it('wraps Feishu bot webhook into a text message', async () => {
    const deliveries: any[] = [];
    const deliveryRepo = {
      findOne: jest.fn(async () => null),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => { deliveries.push(value); return value; }),
    };
    const http = { post: jest.fn(async (_url: string, _body: string) => ({ status: 200, data: '{"code":0,"msg":"success"}' })) };
    const service = new WebhookDeliveryService(deliveryRepo as never, http as never, new WebhookSignatureService());

    await service.deliver({
      notificationId: 'notification-1',
      channel: { id: 'channel-1', url: 'https://open.feishu.cn/open-apis/bot/v2/hook/abc', headers: {} },
      payload: { event: 'FAILURE', scheduleId: 'schedule-1', scheduleName: '测试环境冒烟', scenarioName: 'moondrop-service-smoke-e2e', scenarioVersion: 3, runId: 'run-1', occurredAt: '2026-12-02T00:00:00.000Z' },
    });

    const body = JSON.parse(http.post.mock.calls[0][1] as string) as { msg_type: string; content: { text: string } };
    expect(body.msg_type).toBe('text');
    expect(body.content.text).toContain('拨测失败');
    expect(body.content.text).toContain('调度：测试环境冒烟');
    expect(body.content.text).toContain('场景：moondrop-service-smoke-e2e / v3');
    expect(body.content.text).not.toContain('schedule-1');
    expect(deliveries[0].status).toBe('SUCCESS');
  });

  it('marks Feishu business error as RETRY even when HTTP status is 200', async () => {
    const deliveries: any[] = [];
    const deliveryRepo = {
      findOne: jest.fn(async () => null),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => { deliveries.push(value); return value; }),
    };
    const http = { post: jest.fn(async (_url: string, _body: string) => ({ status: 200, data: '{"code":19001,"msg":"sign match fail"}' })) };
    const service = new WebhookDeliveryService(deliveryRepo as never, http as never, new WebhookSignatureService());

    await service.deliver({
      notificationId: 'notification-1',
      channel: { id: 'channel-1', url: 'https://open.feishu.cn/open-apis/bot/v2/hook/abc', headers: {}, secret: 'feishu-secret' },
      payload: { event: 'FAILURE', scheduleId: 'schedule-1', runId: 'run-1', occurredAt: '2026-12-02T00:00:00.000Z' },
    });

    expect(deliveries[0].status).toBe('RETRY');
  });
});
