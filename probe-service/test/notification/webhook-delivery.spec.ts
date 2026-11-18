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
});
