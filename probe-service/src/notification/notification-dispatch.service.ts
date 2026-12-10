import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThanOrEqual, Repository } from 'typeorm';
import { CryptoService } from '../common/crypto.service';
import { NotificationModel } from './notification.model';
import { WebhookChannelModel } from './webhook-channel.model';
import { WebhookDeliveryService } from './webhook-delivery.service';
import { ScheduleModel } from '../schedule/schedule.model';

@Injectable()
export class NotificationDispatchService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  /** 正在执行的分发任务：定时器与事件回调会并发触发，用它避免同一批事件被处理两次 */
  private running?: Promise<void>;
  constructor(
    @InjectRepository(NotificationModel) private readonly notifications: Repository<NotificationModel>,
    @InjectRepository(WebhookChannelModel) private readonly channels: Repository<WebhookChannelModel>,
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
    private readonly delivery: WebhookDeliveryService,
    private readonly crypto: CryptoService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.dispatch(), 10000);
    this.timer.unref();
  }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  async dispatch(): Promise<void> {
    if (this.running) return this.running;
    this.running = this.run().finally(() => { this.running = undefined; });
    return this.running;
  }

  private async run(): Promise<void> {
    const [events, channels] = await Promise.all([
      this.notifications.find({ where: { channelId: IsNull(), status: 'PENDING' }, order: { createdAt: 'ASC' }, take: 50 }),
      this.channels.findBy({ enabled: true }),
    ]);
    for (const event of events) {
      const schedule = await this.schedules.findOneBy({ id: event.scheduleId });
      const selected = schedule?.webhookChannelIds?.length ? channels.filter((channel) => schedule.webhookChannelIds.includes(channel.id)) : channels;
      for (const channel of selected) {
        await this.delivery.deliver({
          notificationId: event.id,
          channel: { id: channel.id, url: channel.url, headers: channel.headers, secret: channel.encryptedSecret ? this.crypto.decrypt(channel.encryptedSecret) : undefined },
          payload: event.payload,
        });
      }
      event.status = 'DISPATCHED'; await this.notifications.save(event);
    }

    const retries = await this.notifications.find({ where: { status: 'RETRY', nextAttemptAt: LessThanOrEqual(new Date()) }, take: 50 });
    for (const retry of retries) {
      const channel = channels.find((item) => item.id === retry.channelId);
      if (!channel || !retry.notificationId) continue;
      await this.delivery.deliver({
        notificationId: retry.notificationId,
        channel: { id: channel.id, url: channel.url, headers: channel.headers, secret: channel.encryptedSecret ? this.crypto.decrypt(channel.encryptedSecret) : undefined },
        payload: retry.payload,
      });
    }
  }
}
