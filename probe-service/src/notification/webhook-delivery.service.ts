import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationModel } from './notification.model';
import { WebhookSignatureService } from './webhook-signature.service';

interface HttpClient { post(url: string, body: string, config: { headers: Record<string, string>; validateStatus: () => boolean }): Promise<{ status: number; data: unknown }>; }
interface DeliveryInput {
  notificationId: string;
  channel: { id: string; url: string; headers: Record<string, string>; secret?: string };
  payload: Record<string, unknown>;
}

@Injectable()
export class WebhookDeliveryService {
  constructor(
    @InjectRepository(NotificationModel) private readonly deliveries: Repository<NotificationModel>,
    @Inject('WEBHOOK_HTTP_CLIENT') private readonly http: HttpClient,
    private readonly signatures: WebhookSignatureService,
  ) {}

  async deliver(input: DeliveryInput) {
    const existing = await this.deliveries.findOne({ where: { notificationId: input.notificationId, channelId: input.channel.id } });
    if (existing?.status === 'SUCCESS') return existing;
    const body = JSON.stringify(input.payload);
    const headers: Record<string, string> = { ...input.channel.headers, 'Content-Type': 'application/json', 'Idempotency-Key': `${input.notificationId}:${input.channel.id}` };
    if (input.channel.secret) headers['X-Probe-Signature'] = this.signatures.sign(body, input.channel.secret);
    const delivery = existing || this.deliveries.create({ notificationId: input.notificationId, channelId: input.channel.id, payload: input.payload, status: 'PENDING', attempts: 0 });
    if (!delivery.scheduleId) delivery.scheduleId = String(input.payload.scheduleId);
    if (!delivery.runId) delivery.runId = String(input.payload.runId);
    if (!delivery.eventType) delivery.eventType = String(input.payload.event) as NotificationModel['eventType'];
    delivery.attempts += 1;
    try {
      const response = await this.http.post(input.channel.url, body, { headers, validateStatus: () => true });
      delivery.status = response.status >= 200 && response.status < 300 ? 'SUCCESS' : 'RETRY';
      delivery.responseStatus = response.status;
      delivery.responseBody = String(response.data ?? '').slice(0, 2048);
    } catch (error) {
      delivery.status = 'RETRY';
      delivery.responseBody = String(error).slice(0, 2048);
    }
    if (delivery.status === 'RETRY') delivery.nextAttemptAt = new Date(Date.now() + Math.min(3600000, 1000 * 2 ** delivery.attempts));
    return this.deliveries.save(delivery);
  }
}
