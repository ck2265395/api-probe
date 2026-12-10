import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac } from 'crypto';
import { Repository } from 'typeorm';
import { NotificationModel } from './notification.model';
import { WebhookSignatureService } from './webhook-signature.service';

interface HttpClient { post(url: string, body: string, config: { headers: Record<string, string>; validateStatus: () => boolean; timeout: number }): Promise<{ status: number; data: unknown }>; }
interface DeliveryInput {
  notificationId: string;
  channel: { id: string; url: string; headers: Record<string, string>; secret?: string };
  payload: Record<string, unknown>;
}

// 飞书/飞书国际版自定义机器人地址，需要按飞书消息体格式发送才会真正出现消息
const FEISHU_BOT_PATTERN = /open\.(feishu\.cn|larksuite\.com)\/open-apis\/bot\//;
const FEISHU_EVENT_LABELS: Record<string, string> = {
  FAILURE: '拨测失败',
  RECOVERY: '拨测恢复',
  CLEANUP_FAILURE: '拨测清理失败',
  CLEANUP_RECOVERY: '拨测清理恢复',
  MANUAL_FAILURE: '手动执行失败',
  MANUAL_CLEANUP_FAILURE: '手动执行清理失败',
};

@Injectable()
export class WebhookDeliveryService {
  constructor(
    @InjectRepository(NotificationModel) private readonly deliveries: Repository<NotificationModel>,
    @Inject('WEBHOOK_HTTP_CLIENT') private readonly http: HttpClient,
    private readonly signatures: WebhookSignatureService,
  ) {}

  async deliver(input: DeliveryInput) {
    const scope = { notificationId: input.notificationId, channelId: input.channel.id };
    let delivery = await this.deliveries.findOne({ where: scope });
    if (delivery?.status === 'SUCCESS') return delivery;
    // 投递记录按 (notificationId, channelId) 唯一：并发分发时唯一约束会拦下重复插入，此处在冲突后复用已有记录
    if (!delivery) {
      try {
        delivery = await this.deliveries.save(this.deliveries.create({
          notificationId: input.notificationId,
          channelId: input.channel.id,
          payload: input.payload,
          status: 'PENDING',
          attempts: 0,
        }));
      } catch (error) {
        if ((error as { code?: string }).code !== '23505') throw error;
        delivery = await this.deliveries.findOneOrFail({ where: scope });
      }
    }
    const isFeishu = FEISHU_BOT_PATTERN.test(input.channel.url);
    const body = isFeishu ? this.buildFeishuBody(input.payload, input.channel.secret) : JSON.stringify(input.payload);
    const headers: Record<string, string> = { ...input.channel.headers, 'Content-Type': 'application/json', 'Idempotency-Key': `${input.notificationId}:${input.channel.id}` };
    if (input.channel.secret) headers['X-Probe-Signature'] = this.signatures.sign(body, input.channel.secret);
    if (!delivery.scheduleId) delivery.scheduleId = String(input.payload.scheduleId);
    if (!delivery.runId) delivery.runId = String(input.payload.runId);
    if (!delivery.eventType) delivery.eventType = String(input.payload.event) as NotificationModel['eventType'];
    delivery.attempts += 1;
    try {
      const response = await this.http.post(input.channel.url, body, { headers, validateStatus: () => true, timeout: 10000 });
      const ok = response.status >= 200 && response.status < 300 && (!isFeishu || this.isFeishuSuccess(response.data));
      delivery.status = ok ? 'SUCCESS' : 'RETRY';
      delivery.responseStatus = response.status;
      delivery.responseBody = (typeof response.data === 'string' ? response.data : JSON.stringify(response.data ?? '')).slice(0, 2048);
    } catch (error) {
      delivery.status = 'RETRY';
      delivery.responseBody = String(error).slice(0, 2048);
    }
    if (delivery.status === 'RETRY') delivery.nextAttemptAt = new Date(Date.now() + Math.min(3600000, 1000 * 2 ** delivery.attempts));
    return this.deliveries.save(delivery);
  }

  private buildFeishuBody(payload: Record<string, unknown>, secret?: string): string {
    const message: { msg_type: 'text'; content: { text: string }; timestamp?: string; sign?: string } = {
      msg_type: 'text',
      content: { text: this.formatFeishuText(payload) },
    };
    if (secret) {
      const timestamp = String(Math.floor(Date.now() / 1000));
      message.timestamp = timestamp;
      message.sign = createHmac('sha256', `${timestamp}\n${secret}`).update('').digest('base64');
    }
    return JSON.stringify(message);
  }

  private formatFeishuText(payload: Record<string, unknown>): string {
    const event = String(payload.event ?? '');
    const lines = [`【API 拨测】${FEISHU_EVENT_LABELS[event] ?? event}`];
    const schedule = payload.scheduleName ? String(payload.scheduleName) : payload.scheduleId ? `ID ${payload.scheduleId}` : '';
    if (schedule) lines.push(`调度：${schedule}`);
    if (payload.scenarioName) {
      lines.push(`场景：${payload.scenarioName}${payload.scenarioVersion ? ` / v${payload.scenarioVersion}` : ''}`);
    }
    if (payload.occurredAt) lines.push(`时间：${this.formatTime(payload.occurredAt)}`);
    return lines.join('\n');
  }

  private formatTime(value: unknown): string {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
  }

  private isFeishuSuccess(data: unknown): boolean {
    let parsed: unknown = data;
    if (typeof parsed === 'string') {
      try { parsed = JSON.parse(parsed); } catch { return true; }
    }
    if (!parsed || typeof parsed !== 'object') return true;
    const record = parsed as Record<string, unknown>;
    const code = record.code ?? record.StatusCode;
    return code === undefined || Number(code) === 0;
  }
}
